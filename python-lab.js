/**
 * Sales Data Analysis Dashboard - Jupyter Notebook Simulator
 * Mimics Python execution cells, outputs detailed pandas logs, and renders customized Seaborn/Matplotlib style plots.
 */

const PythonLab = (function() {

    // Plot chart handles
    let plot1Chart = null;
    let plot2Chart = null;
    let plot3Chart = null;

    document.addEventListener('DOMContentLoaded', () => {
        // Set up cell run buttons
        document.querySelectorAll('.cell-run-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const cellId = btn.getAttribute('data-cell-id');
                executeCell(cellId);
            });
        });
    });

    /**
     * Executes simulated cell logic
     */
    function executeCell(cellId) {
        const outputDiv = document.getElementById(`cell-output-${cellId}`);
        const consolePre = document.getElementById(`cell-console-${cellId}`);
        const cellNode = document.getElementById(`notebook-cell-${cellId}`);
        const runBtn = cellNode.querySelector('.cell-run-btn');

        if (!outputDiv || !consolePre) return;

        // Show execution loader indicator
        outputDiv.style.display = 'flex';
        consolePre.textContent = 'Kernel executing cell... Synchronizing variables...\n';
        runBtn.innerHTML = `<i data-lucide="loader" class="loading-spinner" style="width:14px;height:14px;border-top-color:#fff;"></i>`;
        lucide.createIcons();

        setTimeout(() => {
            // Restore icon
            runBtn.innerHTML = `<i data-lucide="play" style="width:14px;height:14px;fill:currentColor;"></i>`;
            lucide.createIcons();

            // Run individual calculations
            if (cellId === '1') {
                runRollingAverageCell(consolePre);
            } else if (cellId === '2') {
                runOutlierCell(consolePre);
            } else if (cellId === '3') {
                runCorrelationCell(consolePre);
            }
        }, 600); // Visual simulation lag
    }

    /**
     * Resets all notebook cell displays
     */
    function resetNotebookOutputs() {
        for (let i = 1; i <= 3; i++) {
            const out = document.getElementById(`cell-output-${i}`);
            if (out) out.style.display = 'none';
        }
        if (plot1Chart) { plot1Chart.destroy(); plot1Chart = null; }
        if (plot2Chart) { plot2Chart.destroy(); plot2Chart = null; }
        if (plot3Chart) { plot3Chart.destroy(); plot3Chart = null; }
    }

    /**
     * CELL 1: Rolling Averages Trend (Pandas simulation)
     */
    function runRollingAverageCell(consolePre) {
        const windowDays = parseInt(document.getElementById('param-rolling-window').value);
        const plotStyle = document.getElementById('param-plot-style-1').value;

        // Aggregate daily sales chronologically
        const dailyAggs = {};
        window.rawSalesData.forEach(row => {
            if (!dailyAggs[row.order_date]) dailyAggs[row.order_date] = 0;
            dailyAggs[row.order_date] += row.sales;
        });

        const sortedDates = Object.keys(dailyAggs).sort();
        const salesData = sortedDates.map(d => dailyAggs[d]);

        // Simple moving average JS computation
        const rollingMean = [];
        for (let i = 0; i < salesData.length; i++) {
            let sum = 0;
            let count = 0;
            const startIdx = Math.max(0, i - windowDays + 1);
            for (let j = startIdx; j <= i; j++) {
                sum += salesData[j];
                count++;
            }
            rollingMean.push(parseFloat((sum / count).toFixed(2)));
        }

        // Print Python standard output logs
        consolePre.innerHTML = `[df.info() Details]
RangeIndex: ${window.rawSalesData.length} entries, 0 to ${window.rawSalesData.length - 1}
Data columns (total 18 columns):
 #   Column         Non-Null Count  Dtype  
---  ------         --------------  -----  
 0   order_date     ${window.rawSalesData.length} non-null    datetime64[ns]
 1   sales          ${window.rawSalesData.length} non-null    float64
 2   profit         ${window.rawSalesData.length} non-null    float64
 3   category       ${window.rawSalesData.length} non-null    object 

Applying rolling mean computation: df['sales'].rolling(window=${windowDays}, min_periods=1).mean()
Grouping daily sales... Generated ${sortedDates.length} trading data points.

daily_sales head (5 rows):
         order_date      sales  rolling_mean
0  ${sortedDates[0]}     $${salesData[0].toFixed(2)}        $${rollingMean[0].toFixed(2)}
1  ${sortedDates[1]}     $${salesData[1].toFixed(2)}        $${rollingMean[1].toFixed(2)}
2  ${sortedDates[2]}     $${salesData[2].toFixed(2)}        $${rollingMean[2].toFixed(2)}
3  ${sortedDates[3]}     $${salesData[3].toFixed(2)}        $${rollingMean[3].toFixed(2)}
4  ${sortedDates[4]}     $${salesData[4].toFixed(2)}        $${rollingMean[4].toFixed(2)}

Plot style loaded: plt.style.use('${plotStyle}')
Rendering Matplotlib.pyplot canvas...`;

        // Render Seaborn/Matplotlib styled ApexChart
        // Matplotlib look: plain backgrounds, heavy axis grids, simple colors, solid fonts
        const sampleDates = sortedDates.slice(-60); // plot last 60 dates for crisp visualization
        const sampleSales = salesData.slice(-60);
        const sampleRolling = rollingMean.slice(-60);

        const options = {
            series: [{
                name: 'Daily Sales ($)',
                type: 'line',
                data: sampleSales.map(v => parseFloat(v.toFixed(2)))
            }, {
                name: `${windowDays}-Day Moving Avg`,
                type: 'line',
                data: sampleRolling.map(v => parseFloat(v.toFixed(2)))
            }],
            chart: {
                height: 330,
                type: 'line',
                toolbar: { show: true }, // typical matplotlib save/zoom toolbar
                background: '#ffffff' // pure white matplotlib background
            },
            colors: ['#808080', '#e056fd'], // raw grey daily, neon/purple seaborn line
            stroke: {
                width: [1.5, 3.5],
                curve: 'smooth',
                dashArray: [0, 0]
            },
            title: {
                text: `Figure 1: ${windowDays}-Day Sales Forecasting Moving Average`,
                align: 'center',
                style: { fontSize: '14px', fontFamily: 'DejaVu Sans, sans-serif', color: '#333333', fontWeight: 'bold' }
            },
            xaxis: {
                categories: sampleDates,
                labels: { 
                    rotate: -45,
                    style: { colors: '#333333', fontSize: '9px', fontFamily: 'DejaVu Sans' } 
                },
                title: { text: 'Order Timeline', style: { color: '#333' } }
            },
            yaxis: {
                labels: { 
                    style: { colors: '#333333', fontFamily: 'DejaVu Sans' },
                    formatter: (v) => '$' + v.toLocaleString()
                },
                title: { text: 'Value ($)', style: { color: '#333' } }
            },
            grid: {
                borderColor: '#e2e8f0',
                strokeDashArray: 0,
                show: true
            },
            legend: {
                position: 'top',
                labels: { colors: '#333333' }
            },
            tooltip: { theme: 'light' }
        };

        // Style overrides based on parameter
        if (plotStyle === 'classic') {
            options.colors = ['#1f77b4', '#ff7f0e']; // classic blue and orange matplotlib colors
            options.grid.borderColor = '#cccccc';
        } else if (plotStyle === 'ggplot') {
            options.chart.background = '#e5e5e5'; // ggplot grey background
            options.grid.borderColor = '#ffffff';
            options.grid.strokeDashArray = 2;
        }

        if (plot1Chart) plot1Chart.destroy();
        const plotEl = document.querySelector("#matplotlib-plot-1");
        if (plotEl) {
            plot1Chart = new ApexCharts(plotEl, options);
            plot1Chart.render();
        }
    }

    /**
     * CELL 2: Anomaly Outlier Z-Score (Numpy simulation)
     */
    function runOutlierCell(consolePre) {
        const threshold = parseFloat(document.getElementById('param-z-threshold').value);
        const sortBy = document.getElementById('param-anomaly-sort').value;

        // Calculate profit margins for raw dataset
        const margins = window.rawSalesData.map(r => r.sales > 0 ? (r.profit / r.sales) : 0);
        
        // Stats calculations
        const mean = margins.reduce((acc, m) => acc + m, 0) / margins.length;
        const stdDev = Math.sqrt(margins.reduce((acc, m) => acc + Math.pow(m - mean, 2), 0) / margins.length);

        // Find Anomalies
        const anomalies = [];
        window.rawSalesData.forEach(row => {
            const margin = row.sales > 0 ? (row.profit / row.sales) : 0;
            const zScore = (margin - mean) / stdDev;

            if (Math.abs(zScore) > threshold) {
                anomalies.push({
                    ...row,
                    margin_pct: margin * 100,
                    z_score: zScore
                });
            }
        });

        // Sort anomalies
        if (sortBy === 'sales') {
            anomalies.sort((a, b) => b.sales - a.sales);
        } else if (sortBy === 'profit') {
            anomalies.sort((a, b) => a.profit - b.profit);
        } else if (sortBy === 'discount') {
            anomalies.sort((a, b) => b.discount - a.discount);
        }

        const headRows = anomalies.slice(0, 4);

        consolePre.innerHTML = `Population Metrics calculated on ${window.rawSalesData.length} records:
Mean Profit Margin (mu): ${(mean * 100).toFixed(2)}%
Standard Deviation (sigma): ${(stdDev * 100).toFixed(2)}%

Outlier Threshold: z_score = +/-${threshold} (Standard Deviations)
Identified ${anomalies.length} outlying transactions violating Z-score bounds.

anomalies head (sorted by ${sortBy}):
       order_id          sales      profit    discount   margin_pct   z_score
${headRows.map((r, i) => `${i}   ${r.order_id}     $${r.sales.toFixed(1)}    $${r.profit.toFixed(1)}      ${(r.discount*100).toFixed(0)}%        ${r.margin_pct.toFixed(1)}%       ${r.z_score.toFixed(2)}`).join('\n')}

Plotting outlier distributions (Seaborn scatter overlay)...`;

        // Render Matplotlib scatter representation (Z-score thresholds overlay)
        // Set sample records to graph
        const scatterData = [];
        // normal cases
        window.rawSalesData.slice(0, 200).forEach(r => {
            const margin = r.sales > 0 ? (r.profit / r.sales) : 0;
            const zScore = (margin - mean) / stdDev;
            if (Math.abs(zScore) <= threshold) {
                scatterData.push({ x: r.sales, y: margin * 100, type: 'Normal' });
            }
        });
        // add anomalies
        anomalies.slice(0, 30).forEach(r => {
            scatterData.push({ x: r.sales, y: r.margin_pct, type: 'Outlier' });
        });

        const options = {
            series: [{
                name: 'Standard Transaction',
                data: scatterData.filter(pt => pt.type === 'Normal').map(pt => [pt.x, pt.y])
            }, {
                name: 'Statistical Outliers',
                data: scatterData.filter(pt => pt.type === 'Outlier').map(pt => [pt.x, pt.y])
            }],
            chart: {
                height: 330,
                type: 'scatter',
                toolbar: { show: true },
                background: '#ffffff'
            },
            colors: ['#4a5568', '#f56565'], // grey normal, deep red outlier (classic mathplotlib check)
            title: {
                text: `Figure 2: Transaction Profit Margin Scatter Plot (Z-Thresh: ${threshold})`,
                align: 'center',
                style: { color: '#333', fontSize: '13px', fontWeight: 'bold' }
            },
            xaxis: {
                title: { text: 'Sales Transaction Volume ($)', style: { color: '#333' } },
                labels: { style: { colors: '#333' } }
            },
            yaxis: {
                title: { text: 'Product Profit Margin (%)', style: { color: '#333' } },
                labels: { style: { colors: '#333' } },
                // Add horizontal threshold lines
                max: 100,
                min: -150
            },
            annotations: {
                yaxis: [{
                    y: (mean + threshold * stdDev) * 100,
                    borderColor: '#f56565',
                    strokeDashArray: 4,
                    label: {
                        text: `+${threshold} Sigma Upper Bound`,
                        style: { color: '#fff', background: '#f56565' }
                    }
                }, {
                    y: (mean - threshold * stdDev) * 100,
                    borderColor: '#f56565',
                    strokeDashArray: 4,
                    label: {
                        text: `-${threshold} Sigma Lower Bound`,
                        style: { color: '#fff', background: '#f56565' }
                    }
                }]
            },
            grid: { borderColor: '#e2e8f0' },
            legend: { labels: { colors: '#333' } },
            tooltip: { theme: 'light' }
        };

        if (plot2Chart) plot2Chart.destroy();
        const plotEl = document.querySelector("#matplotlib-plot-2");
        if (plotEl) {
            plot2Chart = new ApexCharts(plotEl, options);
            plot2Chart.render();
        }
    }

    /**
     * CELL 3: Segment Multi-Variable Correlation Matrix (Heatmap)
     */
    function runCorrelationCell(consolePre) {
        const segment = document.getElementById('param-corr-segment').value;
        const cmap = document.getElementById('param-corr-cmap').value;

        // Filter segment
        const subset = segment === 'All' ? 
            window.rawSalesData : 
            window.rawSalesData.filter(r => r.segment === segment);

        // Core Pearson correlations calculation
        // Feature arrays
        const sales = subset.map(r => r.sales);
        const profit = subset.map(r => r.profit);
        const quantity = subset.map(r => r.quantity);
        const discount = subset.map(r => r.discount);

        // Correlation evaluator
        function getPearsonCorr(x, y) {
            const n = x.length;
            const meanX = x.reduce((a, v) => a + v, 0) / n;
            const meanY = y.reduce((a, v) => a + v, 0) / n;
            const num = x.reduce((acc, v, idx) => acc + (v - meanX) * (y[idx] - meanY), 0);
            const den = Math.sqrt(
                x.reduce((acc, v) => acc + Math.pow(v - meanX, 2), 0) * 
                y.reduce((acc, v) => acc + Math.pow(v - meanY, 2), 0)
            );
            return den === 0 ? 0 : parseFloat((num / den).toFixed(5));
        }

        const corrSalesProfit = getPearsonCorr(sales, profit);
        const corrSalesQty = getPearsonCorr(sales, quantity);
        const corrSalesDisc = getPearsonCorr(sales, discount);
        const corrProfitQty = getPearsonCorr(profit, quantity);
        const corrProfitDisc = getPearsonCorr(profit, discount);
        const corrQtyDisc = getPearsonCorr(quantity, discount);

        // Print Python standard logs
        consolePre.innerHTML = `Correlation coefficients computed via Pearson methods:
Target Segment: ${segment}
DataFrame Sample: ${subset.length} records.

[Correlation Pearson Matrix Output]
          sales    profit  quantity  discount
sales     1.00000   ${corrSalesProfit.toFixed(5)}   ${corrSalesQty.toFixed(5)}  ${corrSalesDisc.toFixed(5)}
profit    ${corrSalesProfit.toFixed(5)}   1.00000   ${corrProfitQty.toFixed(5)}  ${corrProfitDisc.toFixed(5)}
quantity  ${corrSalesQty.toFixed(5)}   ${corrProfitQty.toFixed(5)}   1.00000   ${corrQtyDisc.toFixed(5)}
discount  ${corrSalesDisc.toFixed(5)}  ${corrProfitDisc.toFixed(5)}   ${corrQtyDisc.toFixed(5)}   1.00000

Plotting Seaborn Heatmap: sns.heatmap(df[features].corr(), cmap='${cmap}', annot=True)`;

        // Render Heatmap Matrix representation using ApexCharts Heatmap
        const matrixSeries = [
            {
                name: 'discount',
                data: [
                    { x: 'sales', y: corrSalesDisc },
                    { x: 'profit', y: corrProfitDisc },
                    { x: 'quantity', y: corrQtyDisc },
                    { x: 'discount', y: 1.0 }
                ]
            },
            {
                name: 'quantity',
                data: [
                    { x: 'sales', y: corrSalesQty },
                    { x: 'profit', y: corrProfitQty },
                    { x: 'quantity', y: 1.0 },
                    { x: 'discount', y: corrQtyDisc }
                ]
            },
            {
                name: 'profit',
                data: [
                    { x: 'sales', y: corrSalesProfit },
                    { x: 'profit', y: 1.0 },
                    { x: 'quantity', y: corrProfitQty },
                    { x: 'discount', y: corrProfitDisc }
                ]
            },
            {
                name: 'sales',
                data: [
                    { x: 'sales', y: 1.0 },
                    { x: 'profit', y: corrSalesProfit },
                    { x: 'quantity', y: corrSalesQty },
                    { x: 'discount', y: corrSalesDisc }
                ]
            }
        ];

        // Determine cmap gradient colors
        let gradientColors = ['#2b5c8f', '#ffffff', '#b22222']; // coolwarm cool-warm
        if (cmap === 'viridis') {
            gradientColors = ['#440154', '#21918c', '#fde725'];
        } else if (cmap === 'Blues') {
            gradientColors = ['#f7fbff', '#6baed6', '#08306b'];
        } else if (cmap === 'rocket') {
            gradientColors = ['#03051a', '#b6367a', '#fcfdbf'];
        }

        const options = {
            series: matrixSeries,
            chart: {
                height: 330,
                type: 'heatmap',
                toolbar: { show: false },
                background: '#ffffff'
            },
            dataLabels: {
                enabled: true,
                style: {
                    colors: ['#000000'],
                    fontFamily: 'DejaVu Sans',
                    fontWeight: 'bold'
                },
                formatter: (val) => Number(val).toFixed(2)
            },
            plotOptions: {
                heatmap: {
                    colorScale: {
                        ranges: [{
                            from: -1.0,
                            to: 1.0,
                            color: '#ffffff' // dynamically handled by scale below
                        }]
                    }
                }
            },
            title: {
                text: `Figure 3: Pearson Coefficient Matrix (${segment})`,
                align: 'center',
                style: { color: '#333', fontSize: '13px', fontWeight: 'bold' }
            },
            xaxis: {
                labels: { style: { colors: '#333', fontFamily: 'DejaVu Sans' } }
            },
            yaxis: {
                labels: { style: { colors: '#333', fontFamily: 'DejaVu Sans' } }
            },
            // Apex Custom Colors scale
            theme: { mode: 'light' },
            colors: [gradientColors[2]] // fallback
        };

        // Inject direct element background overrides for exact Seaborn-Matplotlib visuals
        if (plot3Chart) plot3Chart.destroy();
        const plotEl = document.querySelector("#matplotlib-plot-3");
        if (plotEl) {
            plot3Chart = new ApexCharts(plotEl, options);
            plot3Chart.render();
        }
    }

    return {
        executeCell: executeCell,
        resetNotebookOutputs: resetNotebookOutputs
    };

})();

// Export
window.PythonLab = PythonLab;
