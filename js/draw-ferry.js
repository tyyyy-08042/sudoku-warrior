// 摆渡人：站在小船上撑篙，眼睛上压着两枚铜币，船头挂一盏灯笼。船随水轻轻起伏。
const FerryArt = {
  draw(canvas) {
    const ctx = canvas.getContext('2d'), W = 360, H = 240;
    canvas.width = W * 2; canvas.height = H * 2;
    const frame = now => {
      if (!canvas.isConnected) return;
      const t = now / 1000, bob = Math.sin(t * 1.6) * 3, tilt = Math.sin(t * 1.6 + .6) * .025;
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = ctx.lineJoin = 'round';
      // 黑水
      ctx.fillStyle = '#2b2a2c';
      ctx.fillRect(0, 178, W, H - 178);
      ctx.strokeStyle = '#6d6a6f'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const y = 188 + i * 9, x = (t * 14 + i * 53) % (W + 60) - 60;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 15, y - 3, x + 30, y); ctx.stroke();
      }
      ctx.save();
      ctx.translate(180, 182 + bob); ctx.rotate(tilt);
      // 长篙，插进水里
      ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(48, -118); ctx.lineTo(96, 30); ctx.stroke();
      // 小船
      ctx.fillStyle = '#6b4a2e'; ctx.strokeStyle = '#1c1b18'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-110, -18); ctx.quadraticCurveTo(0, 26, 112, -20);
      ctx.lineTo(96, -4); ctx.quadraticCurveTo(0, 30, -96, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
      // 船头的灯笼
      ctx.strokeStyle = '#1c1b18'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-100, -16); ctx.lineTo(-112, -70); ctx.lineTo(-92, -74); ctx.stroke();
      const flick = .75 + Math.sin(t * 9) * .1 + Math.sin(t * 23) * .06;
      const glow = ctx.createRadialGradient(-92, -58, 2, -92, -58, 34);
      glow.addColorStop(0, 'rgba(255,214,120,' + (.55 * flick) + ')'); glow.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-92, -58, 34, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd36e'; ctx.strokeStyle = '#1c1b18'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(-92, -60, 7, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-92, -74); ctx.lineTo(-92, -70); ctx.stroke();
      // 斗篷：瘦高的身形
      ctx.fillStyle = '#3b3a3f'; ctx.strokeStyle = '#1c1b18'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-6, -150); ctx.quadraticCurveTo(-30, -120, -34, -14);
      ctx.lineTo(34, -14); ctx.quadraticCurveTo(28, -120, 6, -150); ctx.closePath(); ctx.fill(); ctx.stroke();
      // 握篙的手臂
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(14, -104); ctx.lineTo(44, -92); ctx.lineTo(56, -96); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -80); ctx.lineTo(56, -70); ctx.stroke();
      // 兜帽里的脸
      ctx.fillStyle = '#2a2a2e';
      ctx.beginPath(); ctx.ellipse(0, -150, 24, 27, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#efe6d2';
      ctx.beginPath(); ctx.ellipse(0, -144, 15, 18, 0, 0, 7); ctx.fill(); ctx.stroke();
      // 眼睛上的两枚铜币，偶尔闪一下
      const shine = (Math.sin(t * .9) + 1) / 2;
      for (const x of [-6.5, 6.5]) {
        ctx.fillStyle = '#c8962e'; ctx.strokeStyle = '#5a3c0e'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, -148, 5.6, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#efe6d2'; ctx.fillRect(x - 1.4, -149.4, 2.8, 2.8);
        ctx.fillStyle = 'rgba(255,248,210,' + (.25 + shine * .55) + ')';
        ctx.beginPath(); ctx.arc(x - 2, -150.5, 1.4, 0, 7); ctx.fill();
      }
      // 抿着的嘴
      ctx.strokeStyle = '#1c1b18'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-5, -134); ctx.quadraticCurveTo(0, -132, 5, -134); ctx.stroke();
      ctx.restore();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
};
