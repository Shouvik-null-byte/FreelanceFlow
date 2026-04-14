'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Calculator, TrendingUp, DollarSign, FileText, Download, Info, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

interface TaxData {
  totalIncome: number
  totalGSTCollected: number
  totalGSTPaid: number
  netGSTPayable: number
  taxableIncome: number
  estimatedTax: number
  cess: number
  totalTaxLiability: number
  deductions: number
}

export default function TaxesPage() {
  const [taxData, setTaxData] = useState<TaxData | null>(null)
  const [loading, setLoading] = useState(true)
  const [financialYear, setFinancialYear] = useState('2024-25')
  const [showBreakdown, setShowBreakdown] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    fetchTaxData()
  }, [financialYear])

  const fetchTaxData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Get all invoices for the financial year
      const yearStart = financialYear.split('-')[0]
      const { data: invoices, error } = await supabase
        .from('invoices')
        .select('*')
        .eq('user_id', user.id)
        .gte('issue_date', `${yearStart}-04-01`)
        .lte('issue_date', `${parseInt(yearStart) + 1}-03-31`)

      if (error) throw error

      // Calculate totals
      const totalIncome = invoices?.reduce((sum, inv) => sum + inv.amount, 0) || 0
      const totalGSTCollected = invoices?.reduce((sum, inv) => sum + inv.gst, 0) || 0
      const totalGSTPaid = 0 // You can track expenses with GST separately
      const netGSTPayable = totalGSTCollected - totalGSTPaid

      // Tax calculation for Indian freelancers
      const taxableIncome = totalIncome
      let estimatedTax = 0
      
      // New tax regime slabs (FY 2024-25)
      if (taxableIncome <= 300000) {
        estimatedTax = 0
      } else if (taxableIncome <= 600000) {
        estimatedTax = (taxableIncome - 300000) * 0.05
      } else if (taxableIncome <= 900000) {
        estimatedTax = 15000 + (taxableIncome - 600000) * 0.1
      } else if (taxableIncome <= 1200000) {
        estimatedTax = 45000 + (taxableIncome - 900000) * 0.15
      } else if (taxableIncome <= 1500000) {
        estimatedTax = 90000 + (taxableIncome - 1200000) * 0.2
      } else {
        estimatedTax = 150000 + (taxableIncome - 1500000) * 0.3
      }

      // Add 4% cess
      const cess = estimatedTax * 0.04
      const totalTaxLiability = estimatedTax + cess

      setTaxData({
        totalIncome,
        totalGSTCollected,
        totalGSTPaid,
        netGSTPayable,
        taxableIncome,
        estimatedTax,
        cess,
        totalTaxLiability,
        deductions: 0
      })
    } catch (error) {
      toast.error('Failed to fetch tax data')
    } finally {
      setLoading(false)
    }
  }

  const exportTaxReport = () => {
    if (!taxData) return
    
    const report = `
TAX ESTIMATION REPORT - FY ${financialYear}
=========================================

INCOME SUMMARY:
Total Income: ₹${taxData.totalIncome.toLocaleString()}
Taxable Income: ₹${taxData.taxableIncome.toLocaleString()}

GST SUMMARY:
GST Collected: ₹${taxData.totalGSTCollected.toLocaleString()}
GST Paid: ₹${taxData.totalGSTPaid.toLocaleString()}
Net GST Payable: ₹${taxData.netGSTPayable.toLocaleString()}

TAX LIABILITY:
Estimated Tax: ₹${taxData.estimatedTax.toLocaleString()}
Cess (4%): ₹${taxData.cess.toLocaleString()}
Total Tax Liability: ₹${taxData.totalTaxLiability.toLocaleString()}

Note: This is an estimate. Please consult a CA for accurate filing.
    `
    
    const blob = new Blob([report], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tax-report-${financialYear}.txt`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Report downloaded!')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading tax data...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tax Estimator</h1>
          <p className="text-gray-600 mt-1">Calculate your GST and Income Tax liability</p>
        </div>
        <div className="flex gap-3">
          <select
            value={financialYear}
            onChange={(e) => setFinancialYear(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="2023-24">FY 2023-24</option>
            <option value="2024-25">FY 2024-25</option>
            <option value="2025-26">FY 2025-26</option>
          </select>
          <button
            onClick={exportTaxReport}
            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 flex items-center gap-2"
          >
            <Download className="w-5 h-5" />
            Export Report
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          <p className="font-medium mb-1">Tax Estimation Disclaimer</p>
          <p>This is an estimate based on current tax laws. Actual tax liability may vary. Please consult a tax professional for accurate filing.</p>
        </div>
      </div>

      {/* Income Summary Card */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-blue-600" />
            Income Summary
          </h2>
          <button
            onClick={() => setShowBreakdown(!showBreakdown)}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            {showBreakdown ? 'Hide Breakdown' : 'Show Breakdown'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-gray-600 mb-1">Total Income</p>
            <p className="text-3xl font-bold text-gray-900">₹{taxData?.totalIncome.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">For FY {financialYear}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Taxable Income</p>
            <p className="text-3xl font-bold text-gray-900">₹{taxData?.taxableIncome.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">After deductions (if any)</p>
          </div>
        </div>

        {showBreakdown && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="font-semibold text-gray-900 mb-3">Income Breakdown</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Freelance Income:</span>
                <span className="font-medium">₹{taxData?.totalIncome.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Other Income:</span>
                <span className="font-medium">₹0</span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-gray-200 font-semibold">
                <span>Total Gross Income:</span>
                <span>₹{taxData?.totalIncome.toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* GST Summary Card */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
          <Calculator className="w-5 h-5 text-purple-600" />
          GST Summary
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">GST Collected</p>
            <p className="text-2xl font-bold text-blue-600">₹{taxData?.totalGSTCollected.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">18% on services</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">GST Paid</p>
            <p className="text-2xl font-bold text-purple-600">₹{taxData?.totalGSTPaid.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">On business expenses</p>
          </div>
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Net GST Payable</p>
            <p className="text-2xl font-bold text-orange-600">₹{taxData?.netGSTPayable.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">Due quarterly</p>
          </div>
        </div>

        <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
          <p className="text-sm text-yellow-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>If your turnover exceeds ₹20 lakhs, you need to register for GST. File GSTR-3B quarterly and GSTR-1 monthly.</span>
          </p>
        </div>
      </div>

      {/* Income Tax Summary Card */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-green-600" />
          Income Tax Summary
        </h2>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-1">Estimated Tax (New Regime)</p>
              <p className="text-3xl font-bold text-red-600">₹{taxData?.estimatedTax.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Health & Education Cess (4%)</p>
              <p className="text-3xl font-bold text-orange-600">₹{taxData?.cess.toLocaleString()}</p>
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-6 mt-4">
            <p className="text-sm text-gray-600 mb-2">Total Tax Liability</p>
            <p className="text-4xl font-bold text-green-600">₹{taxData?.totalTaxLiability.toLocaleString()}</p>
            <div className="mt-3 flex gap-3">
              <div className="flex-1 text-center p-2 bg-white rounded-lg">
                <p className="text-xs text-gray-500">Quarterly Payment</p>
                <p className="text-lg font-semibold">₹{Math.round((taxData?.totalTaxLiability || 0) / 4).toLocaleString()}</p>
              </div>
              <div className="flex-1 text-center p-2 bg-white rounded-lg">
                <p className="text-xs text-gray-500">Monthly Savings</p>
                <p className="text-lg font-semibold">₹{Math.round((taxData?.totalTaxLiability || 0) / 12).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <h3 className="font-semibold text-gray-900 mb-3">Tax Saving Tips</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <span className="text-green-500">✓</span>
              Invest in ELSS, PPF, or NPS to claim deductions under Section 80C (up to ₹1.5 lakhs)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500">✓</span>
              Claim health insurance premium under Section 80D (up to ₹25,000)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500">✓</span>
              Deduct business expenses like laptop, internet, and home office costs
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500">✓</span>
              Consider presumptive taxation under Section 44ADA (50% of gross receipts)
            </li>
          </ul>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4">
        <button
          onClick={() => window.print()}
          className="flex-1 bg-gray-100 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-200 transition-colors font-medium"
        >
          Print Report
        </button>
        <button
          onClick={exportTaxReport}
          className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-medium flex items-center justify-center gap-2"
        >
          <FileText className="w-5 h-5" />
          Save as PDF
        </button>
      </div>
    </div>
  )
}
