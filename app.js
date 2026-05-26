/**
 * Sales Data Analysis Dashboard - Core Controller
 * Manages global dataset state, filters, tab views, KPIs, BI charts, and dynamic insights.
 */

// Global State
window.rawSalesData = [];
window.filteredSalesData = [];
window.activeTab = 'dashboard';

// Chart Instances
let timelineChart = null;
let categoryChart = null;
let regionChart = null;
let discountChart = null;

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Icons
    lucide.createIcons();

    // 2. Generate Initial Dataset
    regenerateDataset(1100);

    // 3. Set Filter Date Bounds based on data
    initFilterDates();

    // 4. Set up View Switching
    initNavigation();

    // 5. Set up Filters
    initFilters();

    // 6. Draw Dashboard Charts & KPIs
    updateDashboard();

    // 7. Initialize SQL schema visual list
    if (window.SqlPlayground) {
        window.SqlPlayground.initSchema();
    }
});

/**
 * Generates/regenerates mock sales data and resets Alasql table
 */
function regenerateDataset(rowCount = 1100) {
    window.rawSalesData = DataGenerator.generate(rowCount);
    window.filteredSalesData = [...window.rawSalesData];

    // Load data into Alasql table for local SQL Playground
    try {
        if (window.alasql) {
            // Drop existing tables
            alasql('DROP TABLE IF EXISTS sales');
            // Create sales table
            alasql('CREATE TABLE sales');
            // Insert array of objects into Alasql sales table
            alasql('INSERT INTO sales SELECT * FROM ?', [window.rawSalesData]);
            console.log('Database synced with Alasql: sales table populated with', window.rawSalesData.length, 'records.');
        }
    } catch(err) {
        console.error('Failed to sync Alasql database:', err);
    }
}

/**
 * Sets initial dates in filter inputs based on generated dataset range
 */
function initFilterDates() {
    if (window.rawSalesData.length === 0) return;
    const dates = window.rawSalesData.map(r => new Date(r.order_date));
    const minDate = new Date(Math.min(...dates));
    const maxDate = new Date(Math.max(...dates));

    const startInput = document.getElementById('filter-start-date');
    const endInput = document.getElementById('filter-end-date');

    const pad = (n) => String(n).padStart(2, '0');
    
    const minStr = `${minDate.getFullYear()}-${pad(minDate.getMonth()+1)}-${pad(minDate.getDate())}`;
    const maxStr = `${maxDate.getFullYear()}-${pad(maxDate.getMonth()+1)}-${pad(maxDate.getDate())}`;

    startInput.min = minStr;
    startInput.max = maxStr;
    startInput.value = minStr;

    endInput.min = minStr;
    endInput.max = maxStr;
    endInput.value = maxStr;
}

/**
 * Toggles SPA tab views and updates headers
 */
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const views = document.querySelectorAll('.tab-view');
    const viewTitle = document.getElementById('view-title');
    const viewDesc = document.getElementById('view-desc');
    const filterPanel = document.getElementById('global-filters-container');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetTab = link.getAttribute('data-tab');
            window.activeTab = targetTab;

            // Update sidebar selection
            navLinks.forEach(nl => nl.classList.remove('active'));
            link.classList.add('active');

            // Toggle View displays
            views.forEach(v => {
                v.classList.remove('active');
                if (v.id === `view-${targetTab}`) {
                    v.classList.add('active');
                }
            });

            // Update titles & toggle header panel filters based on view context
            if (targetTab === 'dashboard') {
                viewTitle.textContent = "Executive Sales Dashboard";
                viewDesc.textContent = "Monitor financial trends, regional sales, and key performance variables.";
                filterPanel.style.display = 'block';
                updateDashboard(); // Redraw with latest filter states
            } else if (targetTab === 'sql') {
                viewTitle.textContent = "SQL Analytics Playground";
                viewDesc.textContent = "Interact with an in-browser SQLite database and execute custom query statements.";
                filterPanel.style.display = 'none'; // SQL playground uses its own database
                
                // Triggers immediate run of initial query to show off database
                if (window.SqlPlayground) {
                    window.SqlPlayground.runCurrentQuery();
                }
            } else if (targetTab === 'python') {
                viewTitle.textContent = "Python Data Analysis Notebook";
                viewDesc.textContent = "Simulate data engineering models, Z-scores, and correlation matrix visualizations.";
                filterPanel.style.display = 'none';
            }
        });
    });

    // Setup Header Actions
    document.getElementById('refresh-data-btn').addEventListener('click', () => {
        regenerateDataset(1100);
        initFilterDates();
        
        // Refresh appropriate views
        if (window.activeTab === 'dashboard') {
            updateDashboard();
        } else if (window.activeTab === 'sql') {
            if (window.SqlPlayground) {
                window.SqlPlayground.initSchema();
                window.SqlPlayground.runCurrentQuery();
            }
        }
        
        // Reset Python executions
        if (window.PythonLab) {
            window.PythonLab.resetNotebookOutputs();
        }

        // Notify user elegantly
        showNotification('Dataset successfully regenerated with randomized factors!');
    });

    document.getElementById('download-raw-btn').addEventListener('click', () => {
        exportToCSV(window.rawSalesData, 'raw_sales_dataset.csv');
    });
}

/**
 * Attaches filter update listeners
 */
function initFilters() {
    const filters = ['filter-category', 'filter-region', 'filter-segment', 'filter-start-date', 'filter-end-date'];
    filters.forEach(fid => {
        document.getElementById(fid).addEventListener('change', () => {
            applyFilters();
            updateDashboard();
        });
    });
}

/**
 * Filter raw dataset dynamically based on UI filter inputs
 */
function applyFilters() {
    const category = document.getElementById('filter-category').value;
    const region = document.getElementById('filter-region').value;
    const segment = document.getElementById('filter-segment').value;
    const startDate = new Date(document.getElementById('filter-start-date').value);
    const endDate = new Date(document.getElementById('filter-end-date').value);

    // Filter array
    window.filteredSalesData = window.rawSalesData.filter(row => {
        const orderDate = new Date(row.order_date);
        
        const catMatch = category === 'All' || row.category === category;
        const regMatch = region === 'All' || row.region === region;
        const segMatch = segment === 'All' || row.segment === segment;
        const dateMatch = orderDate >= startDate && orderDate <= endDate;

        return catMatch && regMatch && segMatch && dateMatch;
    });
}

/**
 * Computes numbers for KPI Cards and redraws all charts
 */
function updateDashboard() {
    applyFilters(); // Ensure sync

    const totalSales = window.filteredSalesData.reduce((acc, r) => acc + r.sales, 0);
    const totalProfit = window.filteredSalesData.reduce((acc, r) => acc + r.profit, 0);
    const totalOrders = new Set(window.filteredSalesData.map(r => r.order_id)).size;
    const profitMargin = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0;

    // 1. Update KPI Values in DOM
    document.getElementById('kpi-sales').textContent = formatCurrency(totalSales);
    document.getElementById('kpi-profit').textContent = formatCurrency(totalProfit);
    document.getElementById('kpi-margin').textContent = profitMargin.toFixed(1) + '%';
    document.getElementById('kpi-orders').textContent = totalOrders.toLocaleString();

    // 2. Adjust color margins
    const marginKPI = document.getElementById('kpi-margin').parentElement.parentElement;
    if (profitMargin < 15) {
        marginKPI.className = "kpi-card warning";
        document.getElementById('trend-margin').className = "kpi-trend negative";
        document.getElementById('trend-margin').innerHTML = `<i data-lucide="alert-triangle"></i><span>Sub-optimal Margin</span>`;
    } else {
        marginKPI.className = "kpi-card secondary";
        document.getElementById('trend-margin').className = "kpi-trend positive";
        document.getElementById('trend-margin').innerHTML = `<i data-lucide="percent"></i><span>Optimal Performance</span>`;
    }
    
    // Refresh trend icons in newly created tags
    lucide.createIcons();

    // 3. Redraw Charts
    drawTimelineChart();
    drawCategoryChart();
    drawRegionChart();
    drawDiscountCorrelationChart();
    
    // 4. Update Product Leaderboard
    drawLeaderboard();

    // 5. Generate Automated Insights
    generateBusinessInsights(totalSales, totalProfit, profitMargin);
}

/**
 * Draws monthly trend timeline chart (ApexCharts)
 */
function drawTimelineChart() {
    // Pre-aggregate monthly sales and profits
    const monthlyData = {};
    window.filteredSalesData.forEach(row => {
        const date = new Date(row.order_date);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        if (!monthlyData[key]) {
            monthlyData[key] = { sales: 0, profit: 0 };
        }
        monthlyData[key].sales += row.sales;
        monthlyData[key].profit += row.profit;
    });

    const sortedMonths = Object.keys(monthlyData).sort();
    const salesSeries = sortedMonths.map(m => parseFloat(monthlyData[m].sales.toFixed(2)));
    const profitSeries = sortedMonths.map(m => parseFloat(monthlyData[m].profit.toFixed(2)));
    const formattedLabels = sortedMonths.map(m => {
        const [year, month] = m.split('-');
        const monthName = new Date(year, parseInt(month) - 1).toLocaleString('default', { month: 'short' });
        return `${monthName} '${year.slice(2)}`;
    });

    const options = {
        series: [{
            name: 'Total Sales',
            type: 'area',
            data: salesSeries
        }, {
            name: 'Net Profit',
            type: 'line',
            data: profitSeries
        }],
        chart: {
            height: 320,
            type: 'line',
            toolbar: { show: false },
            background: 'transparent'
        },
        stroke: {
            width: [4, 3],
            curve: 'smooth',
            dashArray: [0, 0]
        },
        fill: {
            type: ['gradient', 'solid'],
            gradient: {
                shadeIntensity: 1,
                opacityFrom: 0.35,
                opacityTo: 0.05,
                stops: [0, 90, 100]
            }
        },
        colors: ['#6366f1', '#10b981'],
        theme: { mode: 'dark' },
        markers: { size: 0 },
        xaxis: {
            categories: formattedLabels,
            labels: { style: { colors: '#9ca3af' } },
            axisBorder: { show: false }
        },
        yaxis: [{
            title: { text: 'Sales Amount', style: { color: '#6366f1' } },
            labels: { 
                style: { colors: '#9ca3af' },
                formatter: (v) => formatCurrencyShort(v)
            }
        }, {
            opposite: true,
            title: { text: 'Profit Amount', style: { color: '#10b981' } },
            labels: {
                style: { colors: '#9ca3af' },
                formatter: (v) => formatCurrencyShort(v)
            }
        }],
        grid: {
            borderColor: 'rgba(255,255,255,0.04)',
            strokeDashArray: 4
        },
        tooltip: {
            theme: 'dark',
            x: { show: true },
            y: {
                formatter: (v) => formatCurrency(v)
            }
        },
        legend: {
            labels: { colors: '#fff' },
            position: 'top'
        }
    };

    if (timelineChart) {
        timelineChart.destroy();
    }
    
    const chartEl = document.querySelector("#timeline-chart");
    if (chartEl) {
        timelineChart = new ApexCharts(chartEl, options);
        timelineChart.render();
    }
}

/**
 * Draws Category breakdown doughnut chart (ChartJS)
 */
function drawCategoryChart() {
    const catData = {};
    window.filteredSalesData.forEach(row => {
        if (!catData[row.category]) catData[row.category] = 0;
        catData[row.category] += row.sales;
    });

    const labels = Object.keys(catData);
    const data = labels.map(c => catData[c]);

    if (categoryChart) {
        categoryChart.destroy();
    }

    const canvas = document.getElementById('category-chart');
    if (!canvas) return;

    categoryChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: ['#6366f1', '#06b6d4', '#fbbf24'],
                borderColor: 'rgba(17, 24, 39, 0.9)',
                borderWidth: 2,
                hoverOffset: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#f3f4f6',
                        padding: 16,
                        font: { family: 'Outfit', size: 12 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const val = context.raw;
                            const pct = ((val / total) * 100).toFixed(1);
                            return `${context.label}: ${formatCurrency(val)} (${pct}%)`;
                        }
                    }
                }
            },
            cutout: '72%'
        }
    });
}

/**
 * Draws Regional sales and profits grouped bars (ApexCharts)
 */
function drawRegionChart() {
    const regionsList = ['East', 'West', 'Central', 'South'];
    const regionSales = { 'East': 0, 'West': 0, 'Central': 0, 'South': 0 };
    const regionProfit = { 'East': 0, 'West': 0, 'Central': 0, 'South': 0 };

    window.filteredSalesData.forEach(row => {
        if (regionSales[row.region] !== undefined) {
            regionSales[row.region] += row.sales;
            regionProfit[row.region] += row.profit;
        }
    });

    const salesSeries = regionsList.map(r => parseFloat(regionSales[r].toFixed(2)));
    const profitSeries = regionsList.map(r => parseFloat(regionProfit[r].toFixed(2)));

    const options = {
        series: [{
            name: 'Total Revenue',
            data: salesSeries
        }, {
            name: 'Net Profit',
            data: profitSeries
        }],
        chart: {
            type: 'bar',
            height: 320,
            toolbar: { show: false },
            background: 'transparent'
        },
        colors: ['#06b6d4', '#10b981'],
        theme: { mode: 'dark' },
        plotOptions: {
            bar: {
                horizontal: false,
                columnWidth: '55%',
                borderRadius: 4
            },
        },
        dataLabels: { enabled: false },
        xaxis: {
            categories: regionsList,
            labels: { style: { colors: '#9ca3af' } }
        },
        yaxis: {
            labels: {
                style: { colors: '#9ca3af' },
                formatter: (v) => formatCurrencyShort(v)
            }
        },
        grid: {
            borderColor: 'rgba(255,255,255,0.04)',
            strokeDashArray: 4
        },
        legend: {
            labels: { colors: '#fff' }
        },
        tooltip: {
            theme: 'dark',
            y: {
                formatter: (v) => formatCurrency(v)
            }
        }
    };

    if (regionChart) {
        regionChart.destroy();
    }

    const chartEl = document.querySelector("#region-chart");
    if (chartEl) {
        regionChart = new ApexCharts(chartEl, options);
        regionChart.render();
    }
}

/**
 * Draws pricing and discount correlation scatter chart (ChartJS)
 */
function drawDiscountCorrelationChart() {
    // Extract a representative scatter sample to prevent canvas overload
    // Select up to 120 random points from active selection
    const sampleSize = 120;
    const sampledData = [...window.filteredSalesData];
    // shuffle array
    for (let i = sampledData.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [sampledData[i], sampledData[j]] = [sampledData[j], sampledData[i]];
    }
    const finalSample = sampledData.slice(0, sampleSize);

    const scatterPoints = finalSample.map(r => ({
        x: r.discount * 100, // Discount percent
        y: r.sales > 0 ? (r.profit / r.sales) * 100 : 0, // profit margin percent
        product: r.product_name,
        category: r.category,
        sales: r.sales,
        profit: r.profit
    }));

    if (discountChart) {
        discountChart.destroy();
    }

    const canvas = document.getElementById('discount-chart');
    if (!canvas) return;

    discountChart = new Chart(canvas, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Transactions',
                data: scatterPoints,
                backgroundColor: function(context) {
                    const pt = context.raw;
                    if (!pt) return '#a78bfa';
                    if (pt.y < 0) return '#f43f5e'; // negative profit
                    if (pt.category === 'Technology') return '#818cf8';
                    if (pt.category === 'Furniture') return '#22d3ee';
                    return '#fbbf24'; // Office Supplies
                },
                radius: 6,
                hoverRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const pt = context.raw;
                            return [
                                `Product: ${pt.product}`,
                                `Discount: ${pt.x}%`,
                                `Profit Margin: ${pt.y.toFixed(1)}%`,
                                `Sales: ${formatCurrency(pt.sales)}`,
                                `Profit: ${formatCurrency(pt.profit)}`
                            ];
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Discount Applied (%)',
                        color: '#9ca3af',
                        font: { family: 'Outfit', size: 11 }
                    },
                    grid: { color: 'rgba(255,255,255,0.03)' },
                    ticks: { color: '#9ca3af' }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Profit Margin (%)',
                        color: '#9ca3af',
                        font: { family: 'Outfit', size: 11 }
                    },
                    grid: { color: 'rgba(255,255,255,0.03)' },
                    ticks: { color: '#9ca3af' }
                }
            }
        }
    });
}

/**
 * Renders Top 5 Products list
 */
function drawLeaderboard() {
    const target = document.getElementById('leaderboard-target');
    if (!target) return;

    // Aggregate sales per unique product_name
    const pData = {};
    window.filteredSalesData.forEach(row => {
        if (!pData[row.product_name]) {
            pData[row.product_name] = { name: row.product_name, category: row.category, sales: 0, profit: 0 };
        }
        pData[row.product_name].sales += row.sales;
        pData[row.product_name].profit += row.profit;
    });

    const sortedProducts = Object.values(pData)
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 5);

    if (sortedProducts.length === 0) {
        target.innerHTML = `<div style="text-align:center; padding: 24px; color:var(--text-muted);">No product leaders found in current selections.</div>`;
        return;
    }

    target.innerHTML = sortedProducts.map((p, idx) => `
        <div class="leaderboard-item rank-${idx + 1}">
            <div class="product-info">
                <div class="rank-badge">${idx + 1}</div>
                <div class="product-details">
                    <span class="product-name-txt" title="${p.name}">${p.name}</span>
                    <span class="product-cat">${p.category}</span>
                </div>
            </div>
            <div class="product-metrics">
                <span class="product-sales">${formatCurrency(p.sales)}</span>
                <span class="product-profit ${p.profit < 0 ? 'negative' : ''}">
                    ${p.profit < 0 ? '-' : '+'}${formatCurrency(Math.abs(p.profit))} Net
                </span>
            </div>
        </div>
    `).join('');
}

/**
 * Dynamically evaluates filtered data features to extract complex automated insights
 */
function generateBusinessInsights(sales, profit, margin) {
    const target = document.getElementById('insights-list-target');
    if (!target) return;

    const insights = [];

    // Insight 1: General margin performance alert
    if (margin < 15) {
        insights.push({
            type: 'negative',
            icon: 'alert-circle',
            title: 'Sub-Optimal Margin Detected',
            desc: `Overall margin has fallen to ${margin.toFixed(1)}%. Deep promotional discounts are diluting total profitability metrics.`
        });
    } else if (margin >= 25) {
        insights.push({
            type: 'positive',
            icon: 'check-circle-2',
            title: 'Outstanding Profit Efficiency',
            desc: `Profit margins are standing at a premium rate of ${margin.toFixed(1)}%. Pricing policies are in highly optimized state.`
        });
    } else {
        insights.push({
            type: 'neutral',
            icon: 'info',
            title: 'Stable Margins Maintained',
            desc: `Operating margins average ${margin.toFixed(1)}%, consistent with quarterly target projections.`
        });
    }

    // Insight 2: Category Anomaly Detection (East / Central Furniture discounts)
    // Find Furniture margin specifically
    const furnRows = window.filteredSalesData.filter(r => r.category === 'Furniture');
    if (furnRows.length > 0) {
        const fSales = furnRows.reduce((a, r) => a + r.sales, 0);
        const fProfit = furnRows.reduce((a, r) => a + r.profit, 0);
        const fMargin = (fProfit / fSales) * 100;
        
        if (fMargin < 5) {
            // Find regional trigger
            const eastFurnRows = furnRows.filter(r => r.region === 'East');
            const eastFurnSales = eastFurnRows.reduce((a, r) => a + r.sales, 0);
            const eastFurnProfit = eastFurnRows.reduce((a, r) => a + r.profit, 0);
            const eastFurnMargin = (eastFurnProfit / eastFurnSales) * 100;

            if (eastFurnMargin < 0) {
                insights.push({
                    type: 'warning',
                    icon: 'alert-triangle',
                    title: 'East Furniture Margin Dilution',
                    desc: 'Severe losses identified in East Region Furniture. Corporate discount rates exceeding 40% are creating structural losses.',
                    meta: 'Anomaly detected in sales-discount covariance algorithms'
                });
            } else {
                insights.push({
                    type: 'warning',
                    icon: 'alert-triangle',
                    title: 'Furniture Profitability Squeeze',
                    desc: `Furniture products are generating critically low margins of ${fMargin.toFixed(1)}% due to highly discounted dining tables.`,
                    meta: 'Pricing optimization models flag tables category'
                });
            }
        }
    }

    // Insight 3: High performer check
    const techRows = window.filteredSalesData.filter(r => r.category === 'Technology');
    if (techRows.length > 0) {
        const tSales = techRows.reduce((a, r) => a + r.sales, 0);
        const tShare = (tSales / sales) * 100;
        if (tShare > 45) {
            insights.push({
                type: 'positive',
                icon: 'zap',
                title: 'Technology Dominates Revenue',
                desc: `Technology assets are driving the expansion, accounting for ${tShare.toFixed(1)}% of total filtered revenue.`,
                meta: 'Highly active purchasing detected'
            });
        }
    }

    // Render insights list
    target.innerHTML = insights.slice(0, 3).map(ins => `
        <div class="insight-item ${ins.type}">
            <div class="insight-icon">
                <i data-lucide="${ins.icon}"></i>
            </div>
            <div class="insight-content">
                <span class="insight-title">${ins.title}</span>
                <span class="insight-desc">${ins.desc}</span>
                ${ins.meta ? `<span class="insight-meta">${ins.meta}</span>` : ''}
            </div>
        </div>
    `).join('');

    lucide.createIcons();
}

/**
 * Global Utility Functions
 */
function formatCurrency(value) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2
    }).format(value);
}

function formatCurrencyShort(value) {
    if (value >= 1e6) {
        return '$' + (value / 1e6).toFixed(1) + 'M';
    } else if (value >= 1e3) {
        return '$' + (value / 1e3).toFixed(0) + 'K';
    }
    return '$' + value.toFixed(0);
}

/**
 * Downloads datasets/arrays to JSON/CSV files on user's disk
 */
function exportToCSV(jsonData, filename = 'exported_sales_data.csv') {
    if (!jsonData || jsonData.length === 0) return;

    const headers = Object.keys(jsonData[0]);
    const csvRows = [];
    csvRows.push(headers.join(','));

    for (const row of jsonData) {
        const values = headers.map(h => {
            const val = row[h];
            // Escape double quotes and commas
            const strVal = String(val === null || val === undefined ? '' : val);
            if (strVal.includes(',') || strVal.includes('"') || strVal.includes('\n')) {
                return `"${strVal.replace(/"/g, '""')}"`;
            }
            return strVal;
        });
        csvRows.push(values.join(','));
    }

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/**
 * Displays browser micro toast notification feedback
 */
function showNotification(message) {
    const notifyEl = document.createElement('div');
    notifyEl.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        background: rgba(16, 185, 129, 0.95);
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        font-size: 0.85rem;
        font-weight: 600;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 9999;
        display: flex;
        align-items: center;
        gap: 8px;
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.1);
        transform: translateY(100px);
        opacity: 0;
        transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;
    notifyEl.innerHTML = `<i data-lucide="check" style="width:16px;height:16px;"></i><span>${message}</span>`;
    document.body.appendChild(notifyEl);
    
    // trigger transition
    setTimeout(() => {
        notifyEl.style.transform = 'translateY(0)';
        notifyEl.style.opacity = '1';
        lucide.createIcons();
    }, 10);

    // clear after time
    setTimeout(() => {
        notifyEl.style.transform = 'translateY(100px)';
        notifyEl.style.opacity = '0';
        setTimeout(() => notifyEl.remove(), 300);
    }, 3500);
}

// Make globally available
window.showNotification = showNotification;
window.exportToCSV = exportToCSV;
window.formatCurrency = formatCurrency;
