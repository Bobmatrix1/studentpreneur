import admin from 'firebase-admin';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

import * as path from 'path';

// Initialize Firebase Admin
try {
    const serviceAccountPath = path.join(process.cwd(), 'studentpreneur-ea5be-firebase-adminsdk-fbsvc-6cdb96992b.json');
    
    initializeApp({
        credential: admin.credential.cert(serviceAccountPath)
    });
    console.log('[NotificationService] Firebase Admin initialized successfully using service account file.');
} catch (error) {
    console.error('[NotificationService] Failed to initialize Firebase Admin:', error);
}

const db = getFirestore();
const messaging = getMessaging();

export const startNotificationListener = () => {
    if (admin.apps.length === 0) return;

    console.log('[NotificationService] Starting Firestore listener for announcements...');

    // Listen for new announcements
    db.collection('announcements').onSnapshot(async (snapshot) => {
        for (const change of snapshot.docChanges()) {
            if (change.type === 'added') {
                const announcement = change.doc.data();
                
                // Avoid sending notifications for old announcements (check timestamp)
                const createdAt = new Date(announcement.timestamp).getTime();
                const now = Date.now();
                if (now - createdAt > 5 * 60 * 1000) { // Older than 5 mins
                    continue;
                }

                console.log(`[NotificationService] New announcement detected: ${announcement.title}`);
                await sendPushNotification(announcement);
            }
        }
    });
};

export const startCleanupJob = () => {
    console.log('[NotificationService] Starting cleanup job for expired broadcasts...');
    
    // Run every minute
    setInterval(async () => {
        try {
            const now = Date.now();
            const snapshot = await db.collection('broadcasts').get();
            
            let deletedCount = 0;
            const batch = db.batch();

            snapshot.forEach(doc => {
                const data = doc.data();
                const createdAt = new Date(data.timestamp).getTime();
                // Handle legacy hours (small number) vs milliseconds (large number)
                const durationMs = (data.duration > 100000) ? data.duration : (data.duration || 24) * 60 * 60 * 1000;
                const expiresAt = createdAt + durationMs;

                if (now > expiresAt) {
                    batch.delete(doc.ref);
                    deletedCount++;
                }
            });

            if (deletedCount > 0) {
                await batch.commit();
                console.log(`[NotificationService] Cleaned up ${deletedCount} expired broadcast(s).`);
            }
        } catch (error) {
            console.error('[NotificationService] Error in cleanup job:', error);
        }
    }, 60 * 1000);
};

async function sendPushNotification(announcement: any) {
    try {
        // 1. Get all users with FCM tokens
        // In a real app, you might want to batch this or filter by active users
        const usersSnapshot = await db.collection('users').where('fcmToken', '!=', null).get();
        
        const tokens: string[] = [];
        usersSnapshot.forEach(doc => {
            const data = doc.data();
            if (data.fcmToken) {
                tokens.push(data.fcmToken);
            }
        });

        if (tokens.length === 0) {
            console.log('[NotificationService] No registered devices found.');
            return;
        }

        // 2. Send Multicast Message
        // FCM multicast allows sending to up to 500 tokens at once
        const message = {
            notification: {
                title: announcement.title,
                body: announcement.content
            },
            data: {
                url: announcement.link || '/',
                id: announcement.id || ''
            },
            tokens: tokens
        };

        const response = await messaging.sendEachForMulticast(message);
        console.log(`[NotificationService] Successfully sent message: ${response.successCount} success, ${response.failureCount} failure`);
        
        if (response.failureCount > 0) {
            const failedTokens: string[] = [];
            response.responses.forEach((resp, idx) => {
                if (!resp.success) {
                    const token = tokens[idx];
                    if (token) {
                        failedTokens.push(token);
                    }
                }
            });
            console.log('Failed tokens:', failedTokens);
            // Optionally remove invalid tokens from DB
        }

    } catch (error) {
        console.error('[NotificationService] Error sending notifications:', error);
    }
}
