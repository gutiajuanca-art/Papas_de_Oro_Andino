export const playNuevoPedido = () => {
  const audio = new Audio('/sounds/notification.wav');
  audio.play().catch(e => console.log('Audio bloqueado:', e));
};
