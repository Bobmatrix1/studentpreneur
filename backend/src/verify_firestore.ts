const admin = require('firebase-admin');
const path = require('path');

const serviceAccountPath = path.join(__dirname, '..', 'studentpreneur-ea5be-firebase-adminsdk-fbsvc-6cdb96992b.json');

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
        console.log('Connected! Collections:', collections.map(c => c.id));
    } catch (error) {
        console.error('Connection failed:', error);
    }
}

testConnection();
