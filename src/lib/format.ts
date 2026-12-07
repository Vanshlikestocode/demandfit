export const inr = (n: number) => `${n < -0.5 ? "−" : ""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;
export const kva = (n: number) => `${n.toLocaleString("en-IN")} kVA`;
/** ₹59.5 lakh, ₹1.2 crore */
export const short = (n: number) => (Math.abs(n) >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} cr` : Math.abs(n) >= 1e5 ? `₹${+(n / 1e5).toFixed(1)} lakh` : inr(n));
