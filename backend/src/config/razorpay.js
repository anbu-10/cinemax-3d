import Razorpay from 'razorpay';
import { env, isRazorpayConfigured } from './env.js';

let client = null;

export const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    return null;
  }
  if (!client) {
    client = new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    });
  }
  return client;
};
