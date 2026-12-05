export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt, style } = req.body;

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: 'Введите описание аватарки' });
  }

  const stylePrompts = {
    '3d-avatar': '3d stylized avatar, Pixar and Disney style, vibrant lighting, high detail, centered portrait',
    'cyberpunk': 'cyberpunk neon portrait, futuristic aesthetic, glowing details, digital art',
    'anime': 'high quality anime portrait, Studio Ghibli and modern anime style, clean lines, expressive',
    'sticker': 'die-cut sticker design, white thick border, cute vector illustration, isolated on clean background',
    'pixel': '16-bit retro pixel art avatar, crisp pixels, vibrant palette, game character icon',
  };

  const selectedStyle = stylePrompts[style] || stylePrompts['3d-avatar'];
  const fullPrompt = `${prompt.trim()}, ${selectedStyle}`;
  const seed = Math.floor(Math.random() * 1000000);

  const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    fullPrompt
  )}?width=768&height=768&seed=${seed}&nologo=true`;

  return res.status(200).json({ imageUrl });
}
