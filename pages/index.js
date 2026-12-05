import { useState, useEffect } from 'react';
import Head from 'next/head';
import Script from 'next/script';
import axios from 'axios';

const STYLES = [
  { id: '3d-avatar', label: '3D Мульт', emoji: '🧸' },
  { id: 'cyberpunk', label: 'Киберпанк', emoji: '🤖' },
  { id: 'anime', label: 'Аниме', emoji: '🎌' },
  { id: 'sticker', label: 'Стикер', emoji: '✨' },
  { id: 'pixel', label: 'Пиксель-арт', emoji: '👾' },
];

export default function Home() {
  const [piReady, setPiReady] = useState(false);
  const [user, setUser] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('3d-avatar');
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');

  const initPi = () => {
    if (typeof window !== 'undefined' && window.Pi) {
      window.Pi.init({ version: '2.0', sandbox: false });
      setPiReady(true);
    }
  };

  useEffect(() => {
    initPi();
  }, []);

  const handleAuth = async () => {
    setError('');
    if (!window.Pi) {
      setError('Откройте приложение внутри Pi Browser');
      return;
    }
    try {
      const scopes = ['username', 'payments'];
      const onIncompletePaymentFound = async (payment) => {
        if (payment.transaction?.txid) {
          await axios.post('/api/pi-payment', {
            action: 'complete',
            paymentId: payment.identifier,
            txid: payment.transaction.txid,
          });
        }
      };
      const authResult = await window.Pi.authenticate(scopes, onIncompletePaymentFound);
      setUser(authResult.user);
    } catch (err) {
      setError('Ошибка входа Pi: ' + (err.message || 'Попробуйте снова'));
    }
  };

  const generateAvatar = async () => {
    setStatusText('Нейросеть рисует ваш аватар...');
    const res = await axios.post('/api/generate', { prompt, style });
    setImageUrl(res.data.imageUrl);
    setStatusText('');
    setLoading(false);
  };

  const handlePayAndGenerate = async () => {
    setError('');
    if (!prompt.trim()) {
      setError('Опишите, кого или что нужно нарисовать');
      return;
    }
    if (!user) {
      await handleAuth();
      return;
    }

    setLoading(true);
    setStatusText('Ожидание подтверждения оплаты 0.1 Test-Pi...');

    try {
      await window.Pi.createPayment(
        {
          amount: 0.1,
          memo: `PiAvatar AI: ${prompt.slice(0, 30)}`,
          metadata: { style, prompt },
        },
        {
          onReadyForServerApproval: async (paymentId) => {
            setStatusText('Подтверждение платежа сервером...');
            await axios.post('/api/pi-payment', { action: 'approve', paymentId });
          },
          onReadyForServerCompletion: async (paymentId, txid) => {
            setStatusText('Завершение транзакции в блокчейне...');
            await axios.post('/api/pi-payment', {
              action: 'complete',
              paymentId,
              txid,
            });
            await generateAvatar();
          },
          onCancel: () => {
            setLoading(false);
            setStatusText('');
            setError('Оплата отменена');
          },
          onError: (err) => {
            setLoading(false);
            setStatusText('');
            setError('Ошибка платежа: ' + err.message);
          },
        }
      );
    } catch (err) {
      setLoading(false);
      setStatusText('');
      setError('Не удалось создать платёж: ' + err.message);
    }
  };

  return (
    <>
      <Head>
        <title>PiAvatar AI — Генератор аватарок</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Script
        src="https://sdk.minepi.com/pi-sdk.js"
        strategy="afterInteractive"
        onLoad={initPi}
      />

      <main style={styles.container}>
        <div style={styles.card}>
          <header style={styles.header}>
            <div style={styles.badge}>Testnet MVP</div>
            <h1 style={styles.title}>PiAvatar AI</h1>
            <p style={styles.subtitle}>Создавай уникальные AI-аватары и стикеры за Pi</p>
          </header>

          {!user ? (
            <button onClick={handleAuth} style={styles.authBtn} disabled={!piReady}>
              {piReady ? 'Войти через Pi Network' : 'Загрузка Pi SDK...'}
            </button>
          ) : (
            <div style={styles.userBar}>
              <span>Привет, <b>@{user.username}</b></span>
              <span style={styles.connected}>● Pi подключен</span>
            </div>
          )}

          <div style={styles.section}>
            <label style={styles.label}>1. Выберите стиль</label>
            <div style={styles.styleGrid}>
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStyle(s.id)}
                  style={{
                    ...styles.styleBtn,
                    ...(style === s.id ? styles.styleBtnActive : {}),
                  }}
                >
                  <span style={{ fontSize: '20px' }}>{s.emoji}</span>
                  <span style={{ fontSize: '12px', marginTop: '4px' }}>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={styles.section}>
            <label style={styles.label}>2. Опишите персонажа</label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Например: кот-космонавт в золотом шлеме, неоновый фон..."
              style={styles.textarea}
            />
          </div>

          {error && <div style={styles.error}>{error}</div>}
          {statusText && <div style={styles.status}>{statusText}</div>}

          <button
            onClick={handlePayAndGenerate}
            disabled={loading}
            style={{
              ...styles.generateBtn,
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? 'Обработка...' : 'Создать за 0.1 Test-π'}
          </button>

          {imageUrl && (
            <div style={styles.resultBox}>
              <img src={imageUrl} alt="AI Avatar" style={styles.resultImg} />
              <a
                href={imageUrl}
                target="_blank"
                rel="noreferrer"
                style={styles.downloadBtn}
              >
                Открыть в полном размере
              </a>
            </div>
          )}
        </div>
      </main>
    </>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#120c1f',
    color: '#ffffff',
    fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
    padding: '16px',
    display: 'flex',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: '440px',
    backgroundColor: '#1d1530',
    borderRadius: '20px',
    padding: '20px',
    border: '1px solid #352754',
    boxSizing: 'border-box',
  },
  header: { textAlign: 'center', marginBottom: '20px' },
  badge: {
    display: 'inline-block',
    backgroundColor: '#f5a62322',
    color: '#f5a623',
    fontSize: '11px',
    fontWeight: 'bold',
    padding: '4px 10px',
    borderRadius: '99px',
    marginBottom: '8px',
  },
  title: { margin: '0', fontSize: '26px', fontWeight: '800', color: '#fff' },
  subtitle: { margin: '6px 0 0', fontSize: '14px', color: '#a89ec2' },
  authBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: '12px',
    border: 'none',
    backgroundColor: '#7b3fe4',
    color: '#fff',
    fontWeight: '700',
    fontSize: '15px',
    cursor: 'pointer',
    marginBottom: '16px',
  },
  userBar: {
    display: 'flex',
    justifyContent: 'space-between',
    backgroundColor: '#291e42',
    padding: '10px 14px',
    borderRadius: '12px',
    fontSize: '13px',
    marginBottom: '16px',
  },
  connected: { color: '#4ade80', fontWeight: '600' },
  section: { marginBottom: '16px' },
  label: { display: 'block', fontSize: '13px', color: '#c4b8e0', marginBottom: '8px', fontWeight: '600' },
  styleGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' },
  styleBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '10px 6px',
    borderRadius: '12px',
    border: '1px solid #352754',
    backgroundColor: '#150f24',
    color: '#d8cef0',
    cursor: 'pointer',
  },
  styleBtnActive: {
    borderColor: '#f5a623',
    backgroundColor: '#f5a6231a',
    color: '#fff',
  },
  textarea: {
    width: '100%',
    borderRadius: '12px',
    border: '1px solid #352754',
    backgroundColor: '#150f24',
    color: '#fff',
    padding: '12px',
    fontSize: '14px',
    boxSizing: 'border-box',
    resize: 'none',
  },
  generateBtn: {
    width: '100%',
    padding: '15px',
    borderRadius: '14px',
    border: 'none',
    background: 'linear-gradient(90deg, #f5a623, #e67e22)',
    color: '#120c1f',
    fontWeight: '800',
    fontSize: '16px',
    cursor: 'pointer',
  },
  error: {
    backgroundColor: '#ef444422',
    color: '#fca5a5',
    padding: '10px',
    borderRadius: '10px',
    fontSize: '13px',
    marginBottom: '12px',
  },
  status: {
    backgroundColor: '#3b82f622',
    color: '#93c5fd',
    padding: '10px',
    borderRadius: '10px',
    fontSize: '13px',
    marginBottom: '12px',
    textAlign: 'center',
  },
  resultBox: { marginTop: '20px', textAlign: 'center' },
  resultImg: {
    width: '100%',
    borderRadius: '16px',
    border: '2px solid #f5a623',
    marginBottom: '10px',
  },
  downloadBtn: {
    display: 'inline-block',
    color: '#f5a623',
    fontSize: '14px',
    fontWeight: '600',
    textDecoration: 'none',
  },
};
