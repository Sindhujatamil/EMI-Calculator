import { useState, useEffect, useRef } from 'react'
import './App.css'

function App() {
  const [formData, setFormData] = useState({
    loanAmount: '',
    interestRate: '',
    loanTenure: '',
    tenureType: 'months',
    processingFee: ''
  })

  const [results, setResults] = useState(null)
  const [showAmortization, setShowAmortization] = useState(false)
  const [amortizationType, setAmortizationType] = useState('monthly')
  const [savedCalculations, setSavedCalculations] = useState([])
  const printRef = useRef()

  // Load saved calculations from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('emiCalculations')
    if (saved) {
      setSavedCalculations(JSON.parse(saved))
    }
  }, [])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const calculateEMI = () => {
    const { loanAmount, interestRate, loanTenure, tenureType, processingFee } = formData
    
    if (!loanAmount || !interestRate || !loanTenure) {
      alert('Please fill in all required fields')
      return
    }

    const principal = parseFloat(loanAmount)
    const annualRate = parseFloat(interestRate)
    const monthlyRate = annualRate / (12 * 100)
    const tenure = tenureType === 'years' ? parseInt(loanTenure) * 12 : parseInt(loanTenure)
    const processing = parseFloat(processingFee) || 0

    // EMI Calculation using formula: EMI = [P x R x (1+R)^N] / [(1+R)^N-1]
    const emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)) / 
                (Math.pow(1 + monthlyRate, tenure) - 1)
    
    const totalPayment = emi * tenure
    const totalInterest = totalPayment - principal
    const totalCost = totalPayment + processing

    // Generate amortization schedule
    const amortizationSchedule = []
    let remainingBalance = principal
    
    for (let i = 1; i <= tenure; i++) {
      const interestPayment = remainingBalance * monthlyRate
      const principalPayment = emi - interestPayment
      remainingBalance -= principalPayment
      
      amortizationSchedule.push({
        month: i,
        emi: emi,
        principal: principalPayment,
        interest: interestPayment,
        balance: Math.max(0, remainingBalance)
      })
    }

    const calculationResults = {
      emi: Math.round(emi),
      totalPayment: Math.round(totalPayment),
      totalInterest: Math.round(totalInterest),
      totalCost: Math.round(totalCost),
      processingFee: processing,
      amortizationSchedule,
      inputData: { ...formData },
      timestamp: new Date().toLocaleString()
    }

    setResults(calculationResults)
    
    // Save to localStorage
    const newCalculations = [calculationResults, ...savedCalculations.slice(0, 4)]
    setSavedCalculations(newCalculations)
    localStorage.setItem('emiCalculations', JSON.stringify(newCalculations))
  }

  const resetForm = () => {
    setFormData({
      loanAmount: '',
      interestRate: '',
      loanTenure: '',
      tenureType: 'months',
      processingFee: ''
    })
    setResults(null)
    setShowAmortization(false)
  }

  const downloadPDF = () => {
    const printContent = printRef.current
    const originalContents = document.body.innerHTML
    const printContents = printContent.innerHTML

    document.body.innerHTML = printContents
    window.print()
    document.body.innerHTML = originalContents
    window.location.reload()
  }

  const loadSavedCalculation = (calculation) => {
    setFormData(calculation.inputData)
    setResults(calculation)
  }

  return (
    <div className="app">
      <div className="container">
        <header className="header">
          <h1>EMI Calculator</h1>
          <p>Calculate your Equated Monthly Installment with detailed breakdown</p>
        </header>

        <div className="main-content">
          <div className="form-section">
            <div className="card">
              <h2>Loan Details</h2>
              <div className="form-group">
                <label htmlFor="loanAmount">Loan Amount (₹) *</label>
                <input
                  type="number"
                  id="loanAmount"
                  name="loanAmount"
                  value={formData.loanAmount}
                  onChange={handleInputChange}
                  placeholder="Enter loan amount"
                  min="1000"
                />
              </div>

              <div className="form-group">
                <label htmlFor="interestRate">Interest Rate (Annual %) *</label>
                <input
                  type="number"
                  id="interestRate"
                  name="interestRate"
                  value={formData.interestRate}
                  onChange={handleInputChange}
                  placeholder="Enter interest rate"
                  min="0.1"
                  max="50"
                  step="0.1"
                />
              </div>

              <div className="form-group">
                <label htmlFor="loanTenure">Loan Tenure *</label>
                <div className="tenure-input">
                  <input
                    type="number"
                    id="loanTenure"
                    name="loanTenure"
                    value={formData.loanTenure}
                    onChange={handleInputChange}
                    placeholder="Enter tenure"
                    min="1"
                  />
                  <select
                    name="tenureType"
                    value={formData.tenureType}
                    onChange={handleInputChange}
                  >
                    <option value="months">Months</option>
                    <option value="years">Years</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="processingFee">Processing Fee (₹)</label>
                <input
                  type="number"
                  id="processingFee"
                  name="processingFee"
                  value={formData.processingFee}
                  onChange={handleInputChange}
                  placeholder="Enter processing fee (optional)"
                  min="0"
                />
              </div>

              <div className="button-group">
                <button onClick={calculateEMI} className="btn-primary">
                  Calculate EMI
                </button>
                <button onClick={resetForm} className="btn-secondary">
                  Reset
                </button>
              </div>
            </div>

            {savedCalculations.length > 0 && (
              <div className="card">
                <h3>Recent Calculations</h3>
                <div className="saved-calculations">
                  {savedCalculations.map((calc, index) => (
                    <div key={index} className="saved-item" onClick={() => loadSavedCalculation(calc)}>
                      <div className="saved-details">
                        <span>₹{calc.inputData.loanAmount} @ {calc.inputData.interestRate}%</span>
                        <small>{calc.timestamp}</small>
                      </div>
                      <div className="saved-emi">EMI: ₹{calc.emi}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {results && (
            <div className="results-section">
              <div ref={printRef} className="printable-content">
                <div className="card results-card">
                  <h2>EMI Calculation Results</h2>
                  <div className="results-grid">
                    <div className="result-item">
                      <span className="label">Monthly EMI</span>
                      <span className="value">₹{results.emi.toLocaleString()}</span>
                    </div>
                    <div className="result-item">
                      <span className="label">Total Payment</span>
                      <span className="value">₹{results.totalPayment.toLocaleString()}</span>
                    </div>
                    <div className="result-item">
                      <span className="label">Total Interest</span>
                      <span className="value">₹{results.totalInterest.toLocaleString()}</span>
                    </div>
                    {results.processingFee > 0 && (
                      <div className="result-item">
                        <span className="label">Total Cost (with fees)</span>
                        <span className="value">₹{results.totalCost.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="card">
                  <h3>Payment Breakdown</h3>
                  <PieChart 
                    principal={parseFloat(formData.loanAmount)} 
                    interest={results.totalInterest}
                    processingFee={results.processingFee}
                  />
                </div>

                <div className="card">
                  <h3>Repayment Timeline</h3>
                  <BarChart amortizationSchedule={results.amortizationSchedule} />
                </div>
              </div>

              <div className="card">
                <div className="amortization-controls">
                  <button 
                    onClick={() => setShowAmortization(!showAmortization)}
                    className="btn-secondary"
                  >
                    {showAmortization ? 'Hide' : 'Show'} Amortization Schedule
                  </button>
                  {showAmortization && (
                    <select
                      value={amortizationType}
                      onChange={(e) => setAmortizationType(e.target.value)}
                    >
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  )}
                </div>

                {showAmortization && (
                  <AmortizationTable 
                    schedule={results.amortizationSchedule} 
                    type={amortizationType}
                  />
                )}
              </div>

              <div className="action-buttons">
                <button onClick={downloadPDF} className="btn-primary">
                  Print / Download Report
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Pie Chart Component
function PieChart({ principal, interest, processingFee }) {
  const total = principal + interest + processingFee
  const principalPercentage = (principal / total) * 100
  const interestPercentage = (interest / total) * 100
  const feePercentage = (processingFee / total) * 100

  return (
    <div className="pie-chart-container">
      <div className="pie-chart">
        <svg viewBox="0 0 200 200" className="pie-svg">
          <PieSlice 
            percentage={principalPercentage} 
            offset={0} 
            color="#4CAF50" 
          />
          <PieSlice 
            percentage={interestPercentage} 
            offset={principalPercentage} 
            color="#FF9800" 
          />
          {processingFee > 0 && (
            <PieSlice 
              percentage={feePercentage} 
              offset={principalPercentage + interestPercentage} 
              color="#F44336" 
            />
          )}
        </svg>
      </div>
      <div className="pie-legend">
        <div className="legend-item">
          <span className="legend-color" style={{backgroundColor: '#4CAF50'}}></span>
          <span>Principal: ₹{principal.toLocaleString()} ({principalPercentage.toFixed(1)}%)</span>
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{backgroundColor: '#FF9800'}}></span>
          <span>Interest: ₹{interest.toLocaleString()} ({interestPercentage.toFixed(1)}%)</span>
        </div>
        {processingFee > 0 && (
          <div className="legend-item">
            <span className="legend-color" style={{backgroundColor: '#F44336'}}></span>
            <span>Processing Fee: ₹{processingFee.toLocaleString()} ({feePercentage.toFixed(1)}%)</span>
          </div>
        )}
      </div>
    </div>
  )
}

// Pie Slice Component
function PieSlice({ percentage, offset, color }) {
  const angle = (percentage / 100) * 360
  const startAngle = (offset / 100) * 360
  const endAngle = startAngle + angle
  
  const startAngleRad = (startAngle - 90) * (Math.PI / 180)
  const endAngleRad = (endAngle - 90) * (Math.PI / 180)
  
  const largeArcFlag = angle > 180 ? 1 : 0
  
  const x1 = 100 + 80 * Math.cos(startAngleRad)
  const y1 = 100 + 80 * Math.sin(startAngleRad)
  const x2 = 100 + 80 * Math.cos(endAngleRad)
  const y2 = 100 + 80 * Math.sin(endAngleRad)
  
  const pathData = [
    `M 100 100`,
    `L ${x1} ${y1}`,
    `A 80 80 0 ${largeArcFlag} 1 ${x2} ${y2}`,
    `Z`
  ].join(' ')
  
  return <path d={pathData} fill={color} stroke="#fff" strokeWidth="2" />
}

// Bar Chart Component
function BarChart({ amortizationSchedule }) {
  const yearlyData = []
  let currentYear = { year: 1, principal: 0, interest: 0 }
  
  amortizationSchedule.forEach((month, index) => {
    currentYear.principal += month.principal
    currentYear.interest += month.interest
    
    if ((index + 1) % 12 === 0 || index === amortizationSchedule.length - 1) {
      yearlyData.push({ ...currentYear })
      currentYear = { year: currentYear.year + 1, principal: 0, interest: 0 }
    }
  })

  const maxValue = Math.max(...yearlyData.map(d => d.principal + d.interest))

  return (
    <div className="bar-chart">
      <div className="chart-container">
        {yearlyData.map((data, index) => (
          <div key={index} className="bar-group">
            <div className="bar-stack">
              <div 
                className="bar-segment principal"
                style={{ height: `${(data.principal / maxValue) * 200}px` }}
                title={`Principal: ₹${Math.round(data.principal).toLocaleString()}`}
              ></div>
              <div 
                className="bar-segment interest"
                style={{ height: `${(data.interest / maxValue) * 200}px` }}
                title={`Interest: ₹${Math.round(data.interest).toLocaleString()}`}
              ></div>
            </div>
            <div className="bar-label">Year {data.year}</div>
          </div>
        ))}
      </div>
      <div className="chart-legend">
        <div className="legend-item">
          <span className="legend-color principal"></span>
          <span>Principal</span>
        </div>
        <div className="legend-item">
          <span className="legend-color interest"></span>
          <span>Interest</span>
        </div>
      </div>
    </div>
  )
}

// Amortization Table Component
function AmortizationTable({ schedule, type }) {
  const displayData = type === 'yearly' 
    ? schedule.filter((_, index) => (index + 1) % 12 === 0 || index === schedule.length - 1)
    : schedule.slice(0, 12) // Show first 12 months for monthly view

  return (
    <div className="amortization-table">
      <table>
        <thead>
          <tr>
            <th>{type === 'yearly' ? 'Year' : 'Month'}</th>
            <th>EMI</th>
            <th>Principal</th>
            <th>Interest</th>
            <th>Balance</th>
          </tr>
        </thead>
        <tbody>
          {displayData.map((row, index) => (
            <tr key={index}>
              <td>{type === 'yearly' ? Math.ceil(row.month / 12) : row.month}</td>
              <td>₹{Math.round(row.emi).toLocaleString()}</td>
              <td>₹{Math.round(row.principal).toLocaleString()}</td>
              <td>₹{Math.round(row.interest).toLocaleString()}</td>
              <td>₹{Math.round(row.balance).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {type === 'monthly' && schedule.length > 12 && (
        <p className="table-note">Showing first 12 months. Switch to yearly view for complete overview.</p>
      )}
    </div>
  )
}

export default App
