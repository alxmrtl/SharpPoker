import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

function ProgressChart({ exerciseData, exerciseType }) {
  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#ffffff'
        }
      },
      title: {
        display: true,
        text: `${exerciseType.toUpperCase()} Progress`,
        color: '#ffffff'
      }
    },
    scales: {
      x: {
        ticks: {
          color: '#ffffff'
        },
        grid: {
          color: '#444444'
        }
      },
      y: {
        ticks: {
          color: '#ffffff'
        },
        grid: {
          color: '#444444'
        }
      }
    }
  };

  const getChartData = () => {
    const history = exerciseData.history || [];
    const last7Days = history.slice(-7);
    
    const labels = last7Days.map((_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    });

    if (exerciseType === 'speed') {
      return {
        labels,
        datasets: [
          {
            label: 'High Score',
            data: last7Days.map(session => session.score || 0),
            borderColor: '#26a65b',
            backgroundColor: 'rgba(38, 166, 91, 0.1)',
            tension: 0.3
          },
          {
            label: 'Accuracy %',
            data: last7Days.map(session => session.accuracy || 0),
            borderColor: '#ffd700',
            backgroundColor: 'rgba(255, 215, 0, 0.1)',
            tension: 0.3
          }
        ]
      };
    } else if (exerciseType === 'hunt') {
      return {
        labels,
        datasets: [
          {
            label: 'Accuracy %',
            data: last7Days.map(session => session.accuracy || 0),
            borderColor: '#26a65b',
            backgroundColor: 'rgba(38, 166, 91, 0.1)',
            tension: 0.3
          },
          {
            label: 'Patterns Identified',
            data: last7Days.map(session => session.patterns || 0),
            borderColor: '#ffd700',
            backgroundColor: 'rgba(255, 215, 0, 0.1)',
            tension: 0.3
          }
        ]
      };
    } else if (exerciseType === 'armor') {
      return {
        labels,
        datasets: [
          {
            label: 'Patience Score',
            data: last7Days.map(session => session.patience || 0),
            borderColor: '#26a65b',
            backgroundColor: 'rgba(38, 166, 91, 0.1)',
            tension: 0.3
          },
          {
            label: 'Calibration Score',
            data: last7Days.map(session => session.calibration || 0),
            borderColor: '#ffd700',
            backgroundColor: 'rgba(255, 215, 0, 0.1)',
            tension: 0.3
          }
        ]
      };
    }

    return { labels: [], datasets: [] };
  };

  return (
    <div className="progress-chart">
      <Line data={getChartData()} options={options} />
    </div>
  );
}

export default ProgressChart;