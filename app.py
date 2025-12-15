from flask import Flask, render_template, request, jsonify
import numpy as np
from scipy import stats
import json

app = Flask(__name__)

class MonteCarloTourism:
    def __init__(self, historical_data):
        self.historical_data = np.array(historical_data)
        self.mean = np.mean(self.historical_data)
        self.std = np.std(self.historical_data)
        
    def simulate(self, n_simulations=1000, n_months=12):
        """
        Jalankan simulasi Monte Carlo untuk prediksi pengunjung wisata
        
        Parameters:
        - n_simulations: jumlah simulasi yang akan dijalankan
        - n_months: periode prediksi dalam bulan
        
        Returns:
        - dictionary berisi hasil simulasi dan statistik
        """
        predictions = []
        monthly_predictions = [[] for _ in range(n_months)]
        
        # Ambil nilai terakhir dari data historis sebagai starting point
        last_value = self.historical_data[-1]
        
        for sim in range(n_simulations):
            current_value = last_value
            sim_results = []
            
            for month in range(n_months):
                # Growth rate dengan distribusi normal
                # Asumsi: pertumbuhan bulanan antara -2% hingga 8%
                growth_rate = np.random.uniform(-0.02, 0.08)
                
                # Random shock berdasarkan volatilitas historis
                random_shock = np.random.normal(0, self.std * 0.3)
                
                # Hitung nilai prediksi
                current_value = current_value * (1 + growth_rate) + random_shock
                
                # Constraint: minimal 50,000 pengunjung
                current_value = max(50000, current_value)
                
                sim_results.append(current_value)
                monthly_predictions[month].append(current_value)
            
            predictions.append(sim_results)
        
        # Hitung statistik untuk setiap bulan
        monthly_stats = []
        for month_idx, month_data in enumerate(monthly_predictions):
            sorted_data = sorted(month_data)
            monthly_stats.append({
                'month': f'Bulan {month_idx + 1}',
                'mean': int(np.mean(month_data)),
                'median': int(np.median(month_data)),
                'std': int(np.std(month_data)),
                'p10': int(np.percentile(sorted_data, 10)),
                'p25': int(np.percentile(sorted_data, 25)),
                'p50': int(np.percentile(sorted_data, 50)),
                'p75': int(np.percentile(sorted_data, 75)),
                'p90': int(np.percentile(sorted_data, 90)),
                'min': int(min(month_data)),
                'max': int(max(month_data))
            })
        
        # Distribusi untuk bulan terakhir
        last_month_data = monthly_predictions[-1]
        hist, bin_edges = np.histogram(last_month_data, bins=20)
        distribution = []
        for i in range(len(hist)):
            distribution.append({
                'range': f'{int(bin_edges[i]/1000)}K-{int(bin_edges[i+1]/1000)}K',
                'count': int(hist[i]),
                'midpoint': int((bin_edges[i] + bin_edges[i+1])/2)
            })
        
        # Summary
        last_month_stats = monthly_stats[-1]
        summary = {
            'avg_prediction': last_month_stats['mean'],
            'min_prediction': last_month_stats['min'],
            'max_prediction': last_month_stats['max'],
            'confidence_90': [last_month_stats['p10'], last_month_stats['p90']],
            'confidence_50': [last_month_stats['p25'], last_month_stats['p75']],
            'std_dev': last_month_stats['std']
        }
        
        return {
            'monthly_stats': monthly_stats,
            'distribution': distribution,
            'summary': summary,
            'n_simulations': n_simulations,
            'n_months': n_months
        }

# Data historis (contoh: data pengunjung 12 bulan terakhir)
historical_data = [
    85000, 92000, 88000, 95000, 102000, 98000,
    105000, 110000, 107000, 115000, 120000, 118000
]

@app.route('/')
def index():
    return render_template('index.html', historical_data=historical_data)

@app.route('/simulate', methods=['POST'])
def simulate():
    try:
        data = request.get_json()
        n_simulations = int(data.get('simulations', 1000))
        n_months = int(data.get('months', 12))
        
        # Validasi input
        n_simulations = max(100, min(10000, n_simulations))
        n_months = max(1, min(24, n_months))
        
        # Jalankan simulasi
        mc = MonteCarloTourism(historical_data)
        results = mc.simulate(n_simulations, n_months)
        
        return jsonify({
            'success': True,
            'data': results
        })
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/api/historical')
def get_historical():
    return jsonify({
        'data': historical_data,
        'stats': {
            'mean': int(np.mean(historical_data)),
            'std': int(np.std(historical_data)),
            'min': int(min(historical_data)),
            'max': int(max(historical_data))
        }
    })

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)