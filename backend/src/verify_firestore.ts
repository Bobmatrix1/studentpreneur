import admin from 'firebase-admin';
import * as path from 'path';

const serviceAccountPath = path.join(process.cwd(), 'studentpreneur-ea5be-firebase-adminsdk-fbsvc-6cdb96992b.json');

try {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccountPath)
    });
    console.log('Firebase initialized.');
} catch (e) {
    console.error('Init error:', e);
}

const db = admin.firestore();

async function testConnection() {
    console.log('Attempting to read from Firestore...');
    try {
        const collections = await db.listCollections();
        console.log('Connected! Collections:', collections.map((c: any) => c.id));
    } catch (error) {
        console.error('Connection failed:', error);
    }
}

testConnection();
