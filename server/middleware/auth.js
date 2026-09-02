const { admin, db } = require('../firebaseAdmin');

module.exports = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided. Authorization denied.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    // Verify the Firebase ID token issued by Firebase Auth (client SDK)
    const decoded = await admin.auth().verifyIdToken(token);

    // Fetch the user profile stored in Firestore (name, phone, email)
    const userDoc = await db.collection('users').doc(decoded.uid).get();

    if (!userDoc.exists) {
      return res.status(401).json({ message: 'User profile not found. Token invalid.' });
    }

    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      ...userDoc.data()
    };

    next();
  } catch (err) {
    console.error('Auth middleware error:', err.message);
    return res.status(401).json({ message: 'Token is not valid.' });
  }
};
