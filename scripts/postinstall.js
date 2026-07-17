const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const envExample = path.join(root, '.env.example');
const envFile = path.join(root, '.env');
const dataDir = path.join(root, 'data');

if (!fs.existsSync(envFile) && fs.existsSync(envExample)) {
  fs.copyFileSync(envExample, envFile);
  console.log('Created .env from .env.example');
} else {
  console.log('.env already exists, skipping');
}

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log('Created data/ directory');
}

console.log('Setup complete ✓');
