
export interface ReceiptItem {
  id: string;
  date: string;
  ticketNo: string;
  item: string;
  gross: number;
  tare: number;
  net: number;
  price: number;
  amount: number;
  category: string;
}

export interface ExtractionResult {
  items: Omit<ReceiptItem, 'id'>[];
}
