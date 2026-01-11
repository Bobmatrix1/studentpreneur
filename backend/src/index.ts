import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { startNotificationListener, startCleanupJob } from './notificationService';
import { getFirestore } from 'firebase-admin/firestore';
import * as admin from 'firebase-admin';

import axios from 'axios';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Get Firestore instance
const db = getFirestore();

app.get('/', (req, res) => {
  res.send('StudentPreneur Backend API is running');
});

// Simple test endpoint
app.get('/test', (req, res) => {
    res.json({ status: 'ok', message: 'Backend is reachable' });
});

// Paystack REAL Verification Endpoint
app.post('/paystack-webhook-placeholder', async (req, res) => {
    const { reference, userId } = req.body;
    console.log(`[Backend] Processing verification for user: ${userId}, ref: ${reference}`);

    if (!reference || !userId) {
        console.error('[Backend] Missing userId or reference in request');
        return res.status(400).json({ status: 'error', message: 'Missing reference or userId.' });
    }

    try {
        // 1. Check if we are in a test/bypass mode
        const isTestRef = reference.startsWith('wheel_') || reference.startsWith('manual_') || reference.startsWith('wheel-') || reference.startsWith('WHL_');
        const hasRealSecret = process.env.PAYSTACK_SECRET_KEY && process.env.PAYSTACK_SECRET_KEY.startsWith('sk_');

        console.log(`[Backend] Mode Check - isTestRef: ${isTestRef}, hasRealSecret: ${!!hasRealSecret}`);

        let isVerified = false;

        if (isTestRef && !hasRealSecret) {
            console.log(`[Backend] Auto-verifying test reference: ${reference}`);
            isVerified = true;
        } else {
            console.log(`[Backend] Attempting real API verification with Paystack...`);
            // Real verification with Paystack API
            const paystackResponse = await axios.get(`https://api.paystack.co/transaction/verify/${reference}`, {
                headers: {
                    Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
                },
            });
            const transactionData = paystackResponse.data.data;
            console.log(`[Backend] Paystack API Status: ${transactionData.status}, Amount: ${transactionData.amount}`);
            
            if (transactionData.status === 'success' && transactionData.amount === 100000) {
                isVerified = true;
            }
        }

        // 2. If verified, update Firestore to grant access
        if (isVerified) {
            console.log(`[Backend] Verification successful. Updating Firestore for user: ${userId}`);
            const userDocRef = db.collection('users').doc(userId);
            
            // Check if doc exists
            const docSnap = await userDocRef.get();
            if (!docSnap.exists) {
                console.error(`[Backend] User document ${userId} NOT FOUND in Firestore!`);
                return res.status(404).json({ status: 'error', message: 'User document not found.' });
            }

            await userDocRef.update({
                hasPaidForWheelCreation: true,
                lastWheelPaymentRef: reference,
                lastWheelPaymentDate: new Date().toISOString()
            });

            console.log(`[Backend] Firestore updated. Access granted for user ${userId}.`);
            return res.status(200).json({ status: 'success', message: 'Payment confirmed.' });
        } else {
            console.warn(`[Backend] Verification failed for ref: ${reference}`);
            return res.status(400).json({ status: 'error', message: 'Verification failed.' });
        }

    } catch (error: any) {
        console.error('[Backend] Final Catch Error:', error.response?.data || error.message);
        res.status(500).json({ status: 'error', message: 'Failed to verify with Paystack.' });
    }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`[server]: Server is running at http://0.0.0.0:${port}`);
  startNotificationListener();
  startCleanupJob();
});
