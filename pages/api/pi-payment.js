import axios from 'axios';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { action, paymentId, txid } = req.body;
  const PI_API_KEY = process.env.PI_API_KEY;

  if (!PI_API_KEY) {
    return res.status(500).json({ error: 'PI_API_KEY is not configured' });
  }

  const headers = {
    Authorization: `Key ${PI_API_KEY}`,
    'Content-Type': 'application/json',
  };

  try {
    if (action === 'approve') {
      const response = await axios.post(
        `https://api.minepi.com/v2/payments/${paymentId}/approve`,
        {},
        { headers }
      );
      return res.status(200).json(response.data);
    }

    if (action === 'complete') {
      const response = await axios.post(
        `https://api.minepi.com/v2/payments/${paymentId}/complete`,
        { txid },
        { headers }
      );
      return res.status(200).json(response.data);
    }

    return res.status(400).json({ error: 'Invalid action' });
  } catch (error) {
    console.error('Pi API Error:', error.response?.data || error.message);
    return res.status(500).json({
      error: 'Pi payment error',
      details: error.response?.data || error.message,
    });
  }
}
