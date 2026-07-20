import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { startNotificationListener, startCleanupJob } from './notificationService.js';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import admin from 'firebase-admin';
import cron from 'node-cron';

import axios from 'axios';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

dotenv.config();

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || '',
  },
});

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

// Get Firestore instance
const db = getFirestore();

// --- Autonomous Weekly Reward System ---
const processWeeklyRewards = async () => {
    console.log('[Autonomous System] Starting weekly reward cycle...');
    try {
        const usersRef = db.collection('users');
        const winnersHistoryRef = db.collection('weekly_winners');
        const weekEnding = new Date().toISOString();

        const categories = [
            { key: 'referralCountWeekly', label: 'Referrals', title: 'Weekly Champion! 🏆', msg: 'Top 3 Referrer! Enjoy 100 SP.' },
            { key: 'engagementCountWeekly', label: 'Engagement', title: 'Creator Champion! 👑', msg: 'Top 3 Engagement! Enjoy 100 SP.' },
            { key: 'giftsSentWeekly', label: 'Gifting', title: 'Philanthropist King! 💚', msg: 'Top 3 Gifter! Enjoy 100 SP.' }
        ];

        for (const cat of categories) {
            const snap = await usersRef.orderBy(cat.key, 'desc').limit(3).get();
            const winners = snap.docs
                .filter(d => (d.data()[cat.key] || 0) > 0)
                .map(d => ({
                    uid: d.id,
                    name: d.data().name,
                    score: d.data()[cat.key]
                }));

            if (winners.length > 0) {
                // Log History
                await winnersHistoryRef.add({
                    category: cat.label,
                    winners,
                    timestamp: admin.firestore.Timestamp.now(),
                    weekEnding
                });

                // Reward and Notify
                const batch = db.batch();
                for (const w of winners) {
                    const userRef = usersRef.doc(w.uid);
                    batch.update(userRef, { spTokens: FieldValue.increment(100) });

                    // Log Wallet Transaction
                    const txRef = db.collection(`wallets/${w.uid}/transactions`).doc();
                    batch.set(txRef, {
                        type: 'reward',
                        amount: 0,
                        prize: { label: `Weekly ${cat.label} Winner`, value: 100 },
                        status: 'Completed',
                        timestamp: admin.firestore.Timestamp.now()
                    });

                    // Send In-app Notification
                    const notifRef = db.collection('notifications').doc();
                    batch.set(notifRef, {
                        userId: w.uid,
                        type: 'reward',
                        title: cat.title,
                        message: cat.msg,
                        timestamp: new Date().toISOString(),
                        read: false
                    });
                }
                await batch.commit();
            }
        }

        // RESET ALL WEEKLY COUNTERS
        const allUsersSnap = await usersRef.get();
        const resetBatch = db.batch();
        allUsersSnap.docs.forEach(u => {
            resetBatch.update(u.ref, {
                referralCountWeekly: 0,
                engagementCountWeekly: 0,
                giftsSentWeekly: 0
            });
        });
        await resetBatch.commit();

        // Update System Metadata
        await db.collection('system_metadata').doc('leaderboard').set({
            lastReset: admin.firestore.Timestamp.now()
        }, { merge: true });

        console.log('[Autonomous System] Weekly rewards processed successfully.');
    } catch (e) {
        console.error('[Autonomous System] FAILED to process rewards:', e);
    }
};

// Schedule: Every Sunday at 00:00 (Midnight)
// 0 0 * * 0
cron.schedule('0 0 * * 0', () => {
    processWeeklyRewards();
});

// Start-up Heartbeat check (in case server was down during Sunday midnight)
const checkStartupReset = async () => {
    const metaDoc = await db.collection('system_metadata').doc('leaderboard').get();
    if (metaDoc.exists) {
        const lastReset = metaDoc.data()?.lastReset.toDate();
        const now = new Date();
        const lastSunday = new Date(now);
        lastSunday.setDate(now.getDate() - now.getDay());
        lastSunday.setHours(0, 0, 0, 0);

        if (lastReset < lastSunday) {
            console.log('[Startup Heartbeat] Detected missed Sunday reset. Processing now...');
            await processWeeklyRewards();
        }
    }
};
checkStartupReset();

// --- API Endpoints ---

app.get('/', (req, res) => {
  res.send('StudentPreneur Backend API is running');
});

app.get('/test', (req, res) => {
    res.json({ status: 'ok', message: 'Backend is reachable' });
});

// Cloudflare R2 Pre-signed URL Endpoint
app.post('/api/get-presigned-url', async (req: any, res: any) => {
    try {
        const { fileName, fileType } = req.body;
        if (!fileName || !fileType) {
            return res.status(400).json({ error: 'fileName and fileType are required' });
        }

        // Create unique file name
        const uniqueId = Math.random().toString(36).substring(2, 15) + '_' + Date.now();
        const cleanFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
        const r2Key = `${uniqueId}_${cleanFileName}`;

        const command = new PutObjectCommand({
            Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME || 'studentpreneur-storage',
            Key: r2Key,
            ContentType: fileType,
        });

        const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
        const publicUrl = `${process.env.CLOUDFLARE_R2_PUBLIC_URL}/${r2Key}`;

        res.json({ uploadUrl, publicUrl });
    } catch (e: any) {
        console.error('Error generating pre-signed URL:', e);
        res.status(500).json({ error: 'Failed to generate upload URL', details: e.message });
    }
});

// Paystack Verification (Partial logic shown)
app.post('/paystack-webhook-placeholder', async (req, res) => {
    const { reference, userId } = req.body;
    try {
        const userDocRef = db.collection('users').doc(userId);
        await userDocRef.update({
            hasPaidForWheelCreation: true,
            lastWheelPaymentRef: reference,
            lastWheelPaymentDate: new Date().toISOString()
        });
        res.status(200).json({ status: 'success' });
    } catch (e) {
        res.status(500).send('Error');
    }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`[server]: Server is running at http://0.0.0.0:${port}`);
  startNotificationListener();
  startCleanupJob();
});
