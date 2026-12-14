export const money = (amount: number, currency: string) => new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount / 100);
export const imageUrl = (url: string | undefined | null, width: number) => {
  if (!url?.startsWith('https://res.cloudinary.com/')) return url || '';
  return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_' + width + ',c_limit/');
};
