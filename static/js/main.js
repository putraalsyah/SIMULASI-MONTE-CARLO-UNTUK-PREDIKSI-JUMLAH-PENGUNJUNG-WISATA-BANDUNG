let predictionChart = null;
let distributionChart = null;

// Format number dengan separator
function formatNumber(num) {
    return new Intl.NumberFormat('id-ID').format(num);
}

// Run simulation
document.getElementById('runSimulation').addEventListener('click', async () => {
    const simulations = parseInt(document.getElementById('simulations').value);
    const months = parseInt(document.getElementById('months').value);
    
    // Validasi input
    if (simulations < 100 || simulations > 10000) {
        alert('Jumlah simulasi harus antara 100-10,000');
        return;
    }
    
    if (months < 1 || months > 24) {
        alert('Periode prediksi harus antara 1-24 bulan');
        return;
    }
    
    // Show loading
    document.getElementById('loading').style.display = 'block';
    document.getElementById('results').style.display = 'none';
    document.getElementById('emptyState').style.display = 'none';
    document.getElementById('runSimulation').disabled = true;
    
    try {
        // Call API
        const response = await fetch('/simulate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                simulations: simulations,
                months: months
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayResults(result.data);
        } else {
            throw new Error(result.error || 'Simulation failed');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Terjadi kesalahan saat menjalankan simulasi: ' + error.message);
        document.getElementById('loading').style.display = 'none';
        document.getElementById('emptyState').style.display = 'block';
    } finally {
        document.getElementById('runSimulation').disabled = false;
    }
});

function displayResults(data) {
    // Hide loading, show results
    document.getElementById('loading').style.display = 'none';
    document.getElementById('results').style.display = 'block';
    
    // Update summary cards
    document.getElementById('avgPrediction').textContent = formatNumber(data.summary.avg_prediction);
    document.getElementById('maxPrediction').textContent = formatNumber(data.summary.max_prediction);
    document.getElementById('minPrediction').textContent = formatNumber(data.summary.min_prediction);
    document.getElementById('confidence90').textContent = 
        `${formatNumber(data.summary.confidence_90[0])} - ${formatNumber(data.summary.confidence_90[1])}`;
    
    // Render prediction chart
    renderPredictionChart(data.monthly_stats);
    
    // Render distribution chart
    renderDistributionChart(data.distribution);
}

function renderPredictionChart(monthlyStats) {
    const ctx = document.getElementById('predictionChart').getContext('2d');
    
    // Destroy existing chart
    if (predictionChart) {
        predictionChart.destroy();
    }
    
    const labels = monthlyStats.map(stat => stat.month);
    
    predictionChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'P90 (Optimis)',
                    data: monthlyStats.map(stat => stat.p90),
                    borderColor: '#f59e0b',
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    borderWidth: 2,
                    tension: 0.4
                },
                {
                    label: 'Rata-rata',
                    data: monthlyStats.map(stat => stat.mean),
                    borderColor: '#4f46e5',
                    backgroundColor: 'rgba(79, 70, 229, 0.1)',
                    borderWidth: 3,
                    tension: 0.4
                },
                {
                    label: 'Median (P50)',
                    data: monthlyStats.map(stat => stat.p50),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    borderDash: [5, 5]
                },
                {
                    label: 'P10 (Pesimis)',
                    data: monthlyStats.map(stat => stat.p10),
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderWidth: 2,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 2,
            plugins: {
                legend: {
                    position: 'top',
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + formatNumber(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    ticks: {
                        callback: function(value) {
                            return formatNumber(value);
                        }
                    }
                }
            }
        }
    });
}

function renderDistributionChart(distribution) {
    const ctx = document.getElementById('distributionChart').getContext('2d');
    
    // Destroy existing chart
    if (distributionChart) {
        distributionChart.destroy();
    }
    
    distributionChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: distribution.map(d => d.range),
            datasets: [{
                label: 'Frekuensi',
                data: distribution.map(d => d.count),
                backgroundColor: 'rgba(79, 70, 229, 0.7)',
                borderColor: '#4f46e5',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 2.5,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Frekuensi: ' + context.parsed.y + ' simulasi';
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Jumlah Simulasi'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Rentang Pengunjung'
                    }
                }
            }
        }
    });
}
