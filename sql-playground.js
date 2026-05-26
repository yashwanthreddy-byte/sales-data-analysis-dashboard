/**
 * Sales Data Analysis Dashboard - SQL Playground Controller
 * Manages Alasql execution, Schema listing, tabular results formatting, CSV exports, and dynamic charting.
 */

const SqlPlayground = (function() {
    
    // SQLite Schema representation
    const schemaDefinition = [
        { col: 'id', type: 'INTEGER (Row Key)' },
        { col: 'order_id', type: 'VARCHAR(25)' },
        { col: 'order_date', type: 'DATE (YYYY-MM-DD)' },
        { col: 'year', type: 'INTEGER' },
        { col: 'month', type: 'INTEGER (1-12)' },
        { col: 'customer_name', type: 'VARCHAR(100)' },
        { col: 'segment', type: 'VARCHAR(30)' },
        { col: 'city', type: 'VARCHAR(50)' },
        { col: 'state', type: 'VARCHAR(50)' },
        { col: 'region', type: 'VARCHAR(15)' },
        { col: 'category', type: 'VARCHAR(30)' },
        { col: 'sub_category', type: 'VARCHAR(30)' },
        { col: 'product_name', type: 'VARCHAR(150)' },
        { col: 'sales', type: 'DECIMAL (Revenue)' },
        { col: 'quantity', type: 'INTEGER' },
        { col: 'discount', type: 'DECIMAL (Applied Promotion)' },
        { col: 'profit', type: 'DECIMAL (Net Profits)' },
        { col: 'payment_method', type: 'VARCHAR(30)' }
    ];

    // Execution States
    let queryResults = [];
    let currentPage = 1;
    const pageSize = 8;
    let sqlResultChart = null;
    let autoChartEnabled = false;

    /**
     * Renders Schema column list in side panel
     */
    function initSchema() {
        const schemaTarget = document.getElementById('schema-list-target');
        if (!schemaTarget) return;

        schemaTarget.innerHTML = schemaDefinition.map(s => `
            <li class="schema-item">
                <span class="schema-column">${s.col}</span>
                <span class="schema-type">${s.type}</span>
            </li>
        `).join('');
    }

    /**
     * Initializes SQL views, template loaders, and run events
     */
    document.addEventListener('DOMContentLoaded', () => {
        const runBtn = document.getElementById('sql-run-btn');
        const editor = document.getElementById('sql-input-editor');
        const chartToggle = document.getElementById('sql-chart-toggle');
        const csvBtn = document.getElementById('sql-csv-export');
        
        const prevBtn = document.getElementById('sql-prev-btn');
        const nextBtn = document.getElementById('sql-next-btn');

        if (runBtn) {
            runBtn.addEventListener('click', () => runCurrentQuery());
        }

        // Suggestions / templates loading
        document.querySelectorAll('.suggestion-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const query = btn.getAttribute('data-sql');
                if (editor) {
                    editor.value = query;
                    runCurrentQuery();
                }
            });
        });

        // Pagination buttons
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (currentPage > 1) {
                    currentPage--;
                    renderTablePage();
                }
            });
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                const maxPage = Math.ceil(queryResults.length / pageSize);
                if (currentPage < maxPage) {
                    currentPage++;
                    renderTablePage();
                }
            });
        }

        // CSV Export
        if (csvBtn) {
            csvBtn.addEventListener('click', () => {
                if (queryResults.length > 0 && window.exportToCSV) {
                    window.exportToCSV(queryResults, 'sql_query_export.csv');
                }
            });
        }

        // Visual chart toggle
        if (chartToggle) {
            chartToggle.addEventListener('click', () => {
                const chartPanel = document.getElementById('sql-chart-canvas-area');
                autoChartEnabled = !autoChartEnabled;
                
                if (autoChartEnabled) {
                    chartPanel.style.display = 'flex';
                    chartToggle.classList.add('active');
                    chartToggle.style.background = 'var(--accent-primary-gradient)';
                    chartToggle.style.color = '#fff';
                    plotSQLChart();
                } else {
                    chartPanel.style.display = 'none';
                    chartToggle.classList.remove('active');
                    chartToggle.style.background = 'var(--bg-card)';
                    chartToggle.style.color = 'var(--text-primary)';
                }
            });
        }
    });

    /**
     * Executes query loaded in textarea against Alasql database
     */
    function runCurrentQuery() {
        const editor = document.getElementById('sql-input-editor');
        const loader = document.getElementById('sql-loader');
        const timeStatus = document.getElementById('sql-time-status');
        const statusText = document.getElementById('sql-status-text');

        if (!editor || !window.alasql) return;

        const query = editor.value.trim();
        if (!query) return;

        // Show spinner
        if (loader) loader.style.display = 'flex';
        
        const startTime = performance.now();

        setTimeout(() => {
            try {
                // Execute in Alasql database
                const res = alasql(query);
                
                const duration = (performance.now() - startTime).toFixed(1);
                
                if (Array.isArray(res)) {
                    queryResults = res;
                } else if (typeof res === 'object' && res.data) {
                    queryResults = res.data;
                } else {
                    // Result might be a single number or statement feedback (insert/update)
                    queryResults = [{ Result: String(res) }];
                }

                currentPage = 1;
                
                // Update terminal timing details
                if (timeStatus) {
                    timeStatus.style.borderLeftColor = 'var(--accent-success)';
                }
                if (statusText) {
                    statusText.innerHTML = `Query successful. Returned <strong>${queryResults.length}</strong> rows in <strong>${duration}ms</strong>`;
                }

                // Render Table details
                renderTablePage();

                // Trigger chart updates if toggled
                if (autoChartEnabled) {
                    plotSQLChart();
                }

            } catch (err) {
                console.error("SQL Playground Execution Error:", err);
                if (timeStatus) {
                    timeStatus.style.borderLeftColor = 'var(--accent-danger)';
                }
                if (statusText) {
                    statusText.innerHTML = `<span style="color:var(--accent-danger);">SQL Syntax Error: ${err.message}</span>`;
                }
                // Reset tables
                clearTable();
            } finally {
                if (loader) loader.style.display = 'none';
            }
        }, 80); // Small execution mock lag for visual aesthetics
    }

    /**
     * Renders tabular page inside results grid
     */
    function renderTablePage() {
        const table = document.getElementById('sql-result-table');
        const stats = document.getElementById('sql-table-stats');
        const csvBtn = document.getElementById('sql-csv-export');
        
        const prevBtn = document.getElementById('sql-prev-btn');
        const nextBtn = document.getElementById('sql-next-btn');

        if (!table) return;

        const thead = table.querySelector('thead') || table.createTHead();
        const tbody = table.querySelector('tbody');
        tbody.innerHTML = '';
        thead.innerHTML = '';

        if (queryResults.length === 0) {
            thead.innerHTML = '';
            tbody.innerHTML = `
                <tr class="sql-table-empty">
                    <td colspan="100%">No rows returned from SQL evaluation.</td>
                </tr>
            `;
            stats.textContent = "Showing 0 rows";
            csvBtn.disabled = true;
            prevBtn.disabled = true;
            nextBtn.disabled = true;
            return;
        }

        csvBtn.disabled = false;

        // Retrieve Columns (Keys from first row)
        const columns = Object.keys(queryResults[0]);
        
        // Render headers
        const headerRow = thead.insertRow();
        columns.forEach(col => {
            const th = document.createElement('th');
            th.textContent = col;
            headerRow.appendChild(th);
        });

        // Compute Page offsets
        const totalRows = queryResults.length;
        const maxPage = Math.ceil(totalRows / pageSize);
        
        const startIdx = (currentPage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, totalRows);

        const pageRows = queryResults.slice(startIdx, endIdx);

        // Render rows
        pageRows.forEach(row => {
            const tr = tbody.insertRow();
            columns.forEach(col => {
                const td = tr.insertCell();
                const cellVal = row[col];

                // Check formatting formats
                if (typeof cellVal === 'number') {
                    // Check if represents profits or sales (decimal decimals)
                    if (String(col).toLowerCase().includes('sales') || String(col).toLowerCase().includes('profit') || String(col).toLowerCase().includes('revenue')) {
                        td.textContent = window.formatCurrency ? window.formatCurrency(cellVal) : `$${cellVal.toFixed(2)}`;
                        if (cellVal < 0) td.style.color = 'var(--accent-danger)';
                        else if (String(col).toLowerCase().includes('profit')) td.style.color = 'var(--accent-success)';
                    } else if (String(col).toLowerCase().includes('discount') || String(col).toLowerCase().includes('percent')) {
                        // Check if discount is decimal or percent (e.g. 0.2 vs 20%)
                        td.textContent = cellVal <= 1 && cellVal > 0 ? `${(cellVal * 100).toFixed(0)}%` : `${cellVal.toFixed(1)}%`;
                    } else {
                        td.textContent = cellVal.toLocaleString();
                    }
                } else if (cellVal === null || cellVal === undefined) {
                    td.innerHTML = `<span style="color:var(--text-muted);font-style:italic;">NULL</span>`;
                } else {
                    td.textContent = String(cellVal);
                }
            });
        });

        // Update stats
        stats.innerHTML = `Showing rows <strong>${startIdx + 1} - ${endIdx}</strong> of <strong>${totalRows}</strong>`;

        // Update navigation buttons
        prevBtn.disabled = currentPage === 1;
        nextBtn.disabled = currentPage >= maxPage;
    }

    /**
     * Clears result tables on error
     */
    function clearTable() {
        queryResults = [];
        currentPage = 1;
        renderTablePage();
    }

    /**
     * Automatic SQL Result Chart mapper
     * Dynamically parses output rows and plots in an interactive widget
     */
    function plotSQLChart() {
        if (!autoChartEnabled || queryResults.length === 0) return;

        const chartArea = document.getElementById('sql-chart-canvas-area');
        const titleTxt = document.getElementById('sql-chart-title-txt');

        // Parse column keys
        const columns = Object.keys(queryResults[0]);
        if (columns.length < 2) {
            titleTxt.textContent = "SQL Charts: (Select at least 2 columns to auto-plot a chart)";
            return;
        }

        // Identify X-axis (First text, date, category column) and Y-axis (First number column)
        let xCol = null;
        let yCol = null;

        for (const col of columns) {
            const firstVal = queryResults[0][col];
            if (typeof firstVal === 'number' && !yCol) {
                yCol = col;
            } else if (!xCol) {
                xCol = col;
            }
        }

        // Fallbacks
        if (!yCol) yCol = columns[1];
        if (!xCol) xCol = columns[0];

        titleTxt.innerHTML = `SQL Auto-Plot: <strong>${yCol}</strong> grouped by <strong>${xCol}</strong>`;

        // Gather max 15 data entries for clean display
        const plotData = queryResults.slice(0, 15);
        const categories = plotData.map(r => String(r[xCol] === null ? 'NULL' : r[xCol]));
        const seriesData = plotData.map(r => parseFloat(Number(r[yCol] || 0).toFixed(2)));

        const isTime = xCol.toLowerCase().includes('date') || xCol.toLowerCase().includes('month') || xCol.toLowerCase().includes('year');

        const options = {
            series: [{
                name: yCol,
                data: seriesData
            }],
            chart: {
                type: isTime ? 'line' : 'bar',
                height: 250,
                toolbar: { show: false },
                background: 'transparent'
            },
            colors: ['#4f46e5'],
            stroke: {
                width: 3,
                curve: 'smooth'
            },
            plotOptions: {
                bar: {
                    borderRadius: 4,
                    columnWidth: '45%',
                    distributed: !isTime // colorful columns if bar
                }
            },
            colors: ['#6366f1', '#06b6d4', '#10b981', '#fbbf24', '#f43f5e', '#a78bfa'],
            theme: { mode: 'dark' },
            xaxis: {
                categories: categories,
                labels: { style: { colors: '#9ca3af', fontSize: '10px' } }
            },
            yaxis: {
                labels: {
                    style: { colors: '#9ca3af' },
                    formatter: (v) => v >= 1000 ? '$' + (v/1000).toFixed(0) + 'K' : '$' + v.toFixed(0)
                }
            },
            grid: {
                borderColor: 'rgba(255,255,255,0.03)',
                strokeDashArray: 4
            },
            tooltip: {
                theme: 'dark',
                y: {
                    formatter: (v) => v.toLocaleString()
                }
            },
            legend: { show: false }
        };

        if (sqlResultChart) {
            sqlResultChart.destroy();
        }

        const chartEl = document.querySelector("#sql-interactive-chart");
        if (chartEl) {
            sqlResultChart = new ApexCharts(chartEl, options);
            sqlResultChart.render();
        }
    }

    return {
        initSchema: initSchema,
        runCurrentQuery: runCurrentQuery
    };

})();

// Export
window.SqlPlayground = SqlPlayground;
