export interface Client {
  id: string
  name: string
  email: string
  rate: number
  platform: 'fiverr' | 'upwork' | 'freelancer' | 'direct'
  created_at: string
}

export interface Invoice {
  id: string
  invoice_number: string
  client_id: string
  amount: number
  gst: number
  platform_fee: number
  total_amount: number
  status: 'paid' | 'pending' | 'overdue'
  issue_date: string
  due_date: string
  paid_date?: string
}

export interface Earning {
  id: string
  amount: number
  date: string
  platform: string
  client_id: string
  invoice_id: string
}

export interface TaxSummary {
  total_income: number
  estimated_tax: number
  gst_collected: number
  gst_payable: number
  financial_year: string
}
