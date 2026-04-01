const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: 'seninmail@gmail.com',     // Gmail adresin
    pass: 'abcdefghijklmnop'         // 16 haneli uygulama şifresi
  }
});

transporter.sendMail({
  from: 'seninmail@gmail.com',
  to: 'kendimail@gmail.com',         // Kendi mail adresin (test için)
  subject: 'Basil Bank Test',
  text: 'Mail gönderimi çalışıyor!'
})
.then(() => console.log('✅ Mail gönderildi'))
.catch(err => console.log('❌ Hata:', err.message));