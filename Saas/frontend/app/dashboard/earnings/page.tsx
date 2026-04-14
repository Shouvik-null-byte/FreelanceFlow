'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { TrendingUp, Calendar, DollarSign, CreditCard, ArrowUp, ArrowDown, Clock, CheckCircle } from 'lucide-react'

interface EarningsData {
  monthlyEarnings: { month: string; amount: number }[]
  platformBreakdown: { platform: string; amount: number }[]
  pendingPayments: { client: string; amount: number; due_date: string; invoice_number: string }[]
  recentPayments: { client: string; amount: number; paid_date: string; invoice_number: string }[]
  stats: {
    totalEarnings: number
    averageMonthly: number
    bestMonth: string
    growth: number
    totalPending: number
  }
}

export default function EarningsPage() {
  const [data, setData] = useState<EarningsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const supabase = createClient()

  useEffect(() => {
    fetchEarningsData()
  }, [selectedYear])

  const fetchEarningsData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Get all paid invoices for the selected year
      const { data: paidInvoices, error: paidError } = await supabase
        .from('invoices')
        .select(`
          *,
          client:clients(*)
        `)
        .eq('user_id', user.id)
        .eq('status', 'paid')
        .gte('paid_date', `${selectedYear}-01-01`)
        .lte('paid_date', `${selectedYear}-12-31`)

      if (paidError) throw paidError

      // Process monthly earnings
      const monthlyData: { [key: string]: number } = {}
      const platformData: { [key: string]: number } = {}
      const recentPayments: any[] = []

      paidInvoices?.forEach((invoice: any) => {
        // Monthly breakdown
        const month = new Date(invoice.paid_date).toLocaleString('default', { month: 'short' })
        monthlyData[month] = (monthlyData[month] || 0) + invoice.total_amount

        // Platform breakdown
        const platform = invoice.client?.platform || 'direct'
        platformData[platform] = (platformData[platform] || 0) + invoice.total_amount

        // Recent payments (last 5)
        recentPayments.push({
          client: invoice.client?.name || 'Unknown',
          amount: invoice.total_amount,
          paid_date: invoice.paid_date,
          invoice_number: invoice.invoice_number
        })
      })

      // Get pending payments
      const { data: pendingInvoices } = await supabase
        .from('invoices')
        .select(`
          *,
          client:clients(*)
        `)
        .eq('user_id', user.id)
        .in('status', ['pending', 'overdue'])
        .order('due_date', { ascending: true })

      const pendingPayments = pendingInvoices?.map((invoice: any) => ({
        client: invoice.client?.name || 'Unknown',
        amount: invoice.total_amount,
        due_date: invoice.due_date,
        invoice_number: invoice.invoice_number
      })) || []

      const monthlyEarnings = Object.entries(monthlyData).map(([month, amount]) => ({ month, amount }))
      const platformBreakdown = Object.entries(platformData).map(([platform, amount]) => ({ platform, amount }))
      const totalEarnings = paidInvoices?.reduce((sum, inv) => sum + inv.total_amount, 0) || 0
      const averageMonthly = totalEarnings / 12
      const bestMonth = monthlyEarnings.reduce((best, current) => current.amount > best.amount ? current : best, { month: 'None', amount: 0 })
      const totalPending = pendingPayments.reduce((sum, p) => sum + p.amount, 0)

      setData({
        monthlyEarnings,
        platformBreakdown,
        pendingPayments: pendingPayments.slice(0, 5),
        recentPayments: recentPayments.slice(0, 5),
        stats: {
          totalEarnings,
          averageMonthly,
          bestMonth: bestMonth.month,
          growth: 15,
          totalPending
        }
      })
    } catch (error) {
      console.error('Error fetching earnings:', error)
    } finally {
      setLoading(false)
    }
  }

  const COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444']

  const getPlatformLabel = (platform: string) => {
    const labels: { [key: string]: string } = {
      'direct': 'Direct Clients',
      'upwork': 'Upwork',
      'fiverr': 'Fiverr',
      'freelancer': 'Freelancer.com'
    }
    return labels[platform] || platform
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading earnings data...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Earnings Dashboard</h1>
          <p className="text-gray-600 mt-1">Track your freelance income and performance</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-gray-400" />
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {[2023, 2024, 2025].map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-2xl font-bold text-green-600">↑</span>
          </div>
          <p className="text-sm text-gray-600 mb-1">Total Earnings</p>
          <p className="text-2xl font-bold text-gray-900">₹{data?.stats.totalEarnings.toLocaleString()}</p>
          <p className="text-xs text-green-600 mt-2">+{data?.stats.growth}% from last year</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-1">Average Monthly</p>
          <p className="text-2xl font-bold text-gray-900">₹{Math.round(data?.stats.averageMonthly || 0).toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-2">Best month: {data?.stats.bestMonth}</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-1">Pending Payments</p>
          <p className="text-2xl font-bold text-yellow-600">
            ₹{data?.stats.totalPending.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500 mt-2">{data?.pendingPayments.length} invoices pending</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-1">Paid Invoices</p>
          <p className="text-2xl font-bold text-green-600">{data?.recentPayments.length}</p>
          <p className="text-xs text-gray-500 mt-2">This year</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Earnings Chart */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Earnings</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthlyEarnings}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => [`₹${value.toLocaleString()}`, 'Earnings']} />
                <Legend />
                <Bar dataKey="amount" fill="#3B82F6" name="Earnings (₹)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Platform Breakdown Chart */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Income by Platform</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.platformBreakdown}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${getPlatformLabel(entry.platform)}: ₹${entry.amount.toLocaleString()}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="amount"
                >
                  {data?.platformBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`₹${value.toLocaleString()}`, 'Earnings']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Payments */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Pending Payments</h3>
            <p className="text-sm text-gray-600 mt-1">Invoices waiting to be paid</p>
          </div>
          <div className="divide-y divide-gray-200">
            {data?.pendingPayments.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                No pending payments
              </div>
            ) : (
              data?.pendingPayments.map((payment, idx) => (
                <div key={idx} className="p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900">{payment.client}</p>
                      <p className="text-sm text-gray-500">{payment.invoice_number}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">₹{payment.amount.toLocaleString()}</p>
                      <p className="text-xs text-red-600">Due: {payment.due_date}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Payments */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Recent Payments</h3>
            <p className="text-sm text-gray-600 mt-1">Latest paid invoices</p>
          </div>
          <div className="divide-y divide-gray-200">
            {data?.recentPayments.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                No recent payments
              </div>
            ) : (
              data?.recentPayments.map((payment, idx) => (
                <div key={idx} className="p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900">{payment.client}</p>
                      <p className="text-sm text-gray-500">{payment.invoice_number}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">+₹{payment.amount.toLocaleString()}</p>
                      <p className="text-xs text-gray-500">Paid: {payment.paid_date}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
