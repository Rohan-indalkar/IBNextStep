export function mobileDevice() {
  return (
    navigator.userAgentData?.mobile ||
    /Android|Mobile|iPad|iPhone|iPod|Tablet|Silk\/|Kindle/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}
