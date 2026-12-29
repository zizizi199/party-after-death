/**
 * Chiều cao thật nhìn thấy được. Trên điện thoại, thanh địa chỉ và trình duyệt trong Zalo, Messenger che mất phần dưới nếu chỉ dùng 100%.
 * `--kb` là phần bàn phím ảo che: lúc gõ chat thì chỉ khung chat nhích lên, cảnh giữ nguyên cỡ.
 */
export function bindSize() {
  const v = window.visualViewport, root = document.documentElement.style; let full = 0, wide = 0;
  const fit = () => {
    const h = Math.round(v ? v.height * v.scale : innerHeight), typing = document.activeElement?.tagName === 'INPUT' && (document.activeElement as HTMLInputElement).type !== 'checkbox';
    if (typing && innerWidth === wide && h < full * 0.8) root.setProperty('--kb', `${full - h}px`); else { full = h; wide = innerWidth; root.setProperty('--vh', `${h}px`); root.setProperty('--kb', '0px'); }
    if (scrollX || scrollY) scrollTo(0, 0);
  };
  const late = () => { fit(); setTimeout(fit, 250); setTimeout(fit, 700); }; // iPhone xoay máy xong một lúc mới báo đúng cỡ
  fit(); v?.addEventListener('resize', fit); v?.addEventListener('scroll', fit); addEventListener('resize', fit); addEventListener('orientationchange', late); addEventListener('focusout', late);
  return () => { v?.removeEventListener('resize', fit); v?.removeEventListener('scroll', fit); removeEventListener('resize', fit); removeEventListener('orientationchange', late); removeEventListener('focusout', late); };
}
