export type Currency = 'INR';

export interface CreateGatewayOrderInput {
  localOrderId: string;
  localOrderNumber: string;
  amountInPaise: number;
  currency: Currency;
  receipt: string;
}

export interface CreateGatewayOrderResult {
  provider: 'razorpay';
  gatewayOrderId: string;
  amountInPaise: number;
  currency: Currency;
  publicKeyId: string;
}

export interface FetchedGatewayPayment {
  paymentId: string;
  gatewayOrderId: string;
  amountInPaise: number;
  currency: Currency;
  status: string;
  captured: boolean;
}

export interface RazorpayProvider {
  createOrder(input: CreateGatewayOrderInput): Promise<CreateGatewayOrderResult>;
  verifyCheckoutSignature(input: {
    gatewayOrderId: string;
    gatewayPaymentId: string;
    signature: string;
  }): boolean;
  fetchPayment(gatewayPaymentId: string): Promise<FetchedGatewayPayment>;
  verifyWebhookSignature(rawBody: Buffer, signature: string): boolean;
}

export function assertPositiveSafePaise(amountInPaise: number): void {
  if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
    throw new Error('Payment amount must be a positive safe integer in paise.');
  }
}
