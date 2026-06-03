document.addEventListener('DOMContentLoaded', () => {
    const dataInput = document.getElementById('data-input');
    const calculateBtn = document.getElementById('calculate-btn');
    const errorMessage = document.getElementById('error-message');
    const resultsSection = document.getElementById('results-section');

    // UI Elements
    const statMean = document.getElementById('stat-mean');
    const statMedian = document.getElementById('stat-median');
    const statMode = document.getElementById('stat-mode');
    const statMad = document.getElementById('stat-mad');

    const statMin = document.getElementById('stat-min');
    const statQ1 = document.getElementById('stat-q1');
    const statMedian5 = document.getElementById('stat-median-5');
    const statQ3 = document.getElementById('stat-q3');
    const statMax = document.getElementById('stat-max');

    const svg = document.getElementById('box-plot');
    const dotSvg = document.getElementById('dot-plot');

    calculateBtn.addEventListener('click', () => {
        const inputVal = dataInput.value.trim();
        if (!inputVal) {
            showError("Please enter some data.");
            return;
        }

        // Parse numbers
        const parts = inputVal.split(/[\s,]+/).filter(Boolean);
        let nums = [];
        for (let p of parts) {
            const val = parseFloat(p);
            if (isNaN(val)) {
                showError(`Invalid number found: "${p}". Please enter only numbers separated by commas or spaces.`);
                return;
            }
            nums.push(val);
        }

        if (nums.length === 0) {
            showError("Please enter valid numeric data.");
            return;
        }

        hideError();
        calculateAndRender(nums);
    });

    function showError(msg) {
        errorMessage.textContent = msg;
        errorMessage.classList.remove('hidden');
        resultsSection.classList.add('hidden');
    }

    function hideError() {
        errorMessage.classList.add('hidden');
    }

    function formatNumber(num) {
        return Number.isInteger(num) ? num.toString() : parseFloat(num.toFixed(4)).toString();
    }

    function calculateAndRender(data) {
        // Sort data
        const sorted = [...data].sort((a, b) => a - b);
        const n = sorted.length;

        // Mean
        const sum = sorted.reduce((acc, val) => acc + val, 0);
        const mean = sum / n;

        // Median
        const median = getMedian(sorted);

        // Mode
        const mode = getMode(sorted);
        let modeStr = mode.length === sorted.length ? "None" : mode.map(formatNumber).join(', ');

        // MAD (Mean Absolute Deviation)
        const mad = sorted.reduce((acc, val) => acc + Math.abs(val - mean), 0) / n;

        // 5-Number Summary
        const min = sorted[0];
        const max = sorted[n - 1];
        
        let lowerHalf, upperHalf;
        if (n % 2 === 0) {
            lowerHalf = sorted.slice(0, n / 2);
            upperHalf = sorted.slice(n / 2);
        } else {
            lowerHalf = sorted.slice(0, Math.floor(n / 2));
            upperHalf = sorted.slice(Math.ceil(n / 2));
        }

        // Edge case: if n=1
        const q1 = n === 1 ? min : getMedian(lowerHalf);
        const q3 = n === 1 ? max : getMedian(upperHalf);

        // Update UI
        statMean.textContent = formatNumber(mean);
        statMedian.textContent = formatNumber(median);
        statMode.textContent = modeStr;
        statMad.textContent = formatNumber(mad);

        statMin.textContent = formatNumber(min);
        statQ1.textContent = formatNumber(q1);
        statMedian5.textContent = formatNumber(median);
        statQ3.textContent = formatNumber(q3);
        statMax.textContent = formatNumber(max);

        resultsSection.classList.remove('hidden');

        // Render Box Plot
        renderBoxPlot(min, q1, median, q3, max);
        
        // Render Dot Plot
        renderDotPlot(sorted, min, max);
    }

    function getMedian(arr) {
        const len = arr.length;
        if (len === 0) return 0;
        const mid = Math.floor(len / 2);
        if (len % 2 === 0) {
            return (arr[mid - 1] + arr[mid]) / 2;
        }
        return arr[mid];
    }

    function getMode(arr) {
        const counts = {};
        let maxCount = 0;
        arr.forEach(num => {
            counts[num] = (counts[num] || 0) + 1;
            if (counts[num] > maxCount) {
                maxCount = counts[num];
            }
        });

        const modes = [];
        for (const num in counts) {
            if (counts[num] === maxCount) {
                modes.push(parseFloat(num));
            }
        }
        return modes;
    }

    function renderBoxPlot(min, q1, median, q3, max) {
        // Clear previous SVG contents
        svg.innerHTML = '';

        const width = svg.clientWidth || svg.getBoundingClientRect().width;
        const height = 200;
        const padding = 50; // padding for text

        // X-axis scale
        const dataRange = max - min;
        
        // Handle edge case where min == max
        const isFlat = dataRange === 0;
        
        // Domain expansion for aesthetics (10% padding on each side)
        const displayMin = isFlat ? min - 1 : min - dataRange * 0.1;
        const displayMax = isFlat ? max + 1 : max + dataRange * 0.1;
        const displayRange = displayMax - displayMin;

        function scaleX(val) {
            return padding + ((val - displayMin) / displayRange) * (width - 2 * padding);
        }

        const xMin = scaleX(min);
        const xQ1 = scaleX(q1);
        const xMed = scaleX(median);
        const xQ3 = scaleX(q3);
        const xMax = scaleX(max);

        const centerY = height / 2;
        const boxHeight = 60;
        const whiskerHeight = 30;

        // Namespace for SVG elements
        const svgNS = "http://www.w3.org/2000/svg";

        // Helper to draw a line
        function drawLine(x1, y1, x2, y2, color = '#38bdf8', strokeWidth = 2) {
            const line = document.createElementNS(svgNS, 'line');
            line.setAttribute('x1', x1);
            line.setAttribute('y1', y1);
            line.setAttribute('x2', x2);
            line.setAttribute('y2', y2);
            line.setAttribute('stroke', color);
            line.setAttribute('stroke-width', strokeWidth);
            svg.appendChild(line);
        }

        // Helper to draw a rect
        function drawRect(x, y, w, h, fill = 'rgba(56, 189, 248, 0.2)', stroke = '#38bdf8', strokeWidth = 2) {
            const rect = document.createElementNS(svgNS, 'rect');
            rect.setAttribute('x', x);
            rect.setAttribute('y', y);
            rect.setAttribute('width', Math.max(0.1, w)); // prevent negative or 0 width
            rect.setAttribute('height', h);
            rect.setAttribute('fill', fill);
            rect.setAttribute('stroke', stroke);
            rect.setAttribute('stroke-width', strokeWidth);
            svg.appendChild(rect);
        }

        // Helper to draw text
        function drawText(x, y, text, anchor = 'middle') {
            const t = document.createElementNS(svgNS, 'text');
            t.setAttribute('x', x);
            t.setAttribute('y', y);
            t.setAttribute('fill', '#f8fafc');
            t.setAttribute('font-size', '12px');
            t.setAttribute('font-family', 'Inter, sans-serif');
            t.setAttribute('text-anchor', anchor);
            t.textContent = text;
            svg.appendChild(t);
        }

        // Left whisker (min to q1)
        drawLine(xMin, centerY, xQ1, centerY);
        // Right whisker (q3 to max)
        drawLine(xQ3, centerY, xMax, centerY);

        // Left cap (min)
        drawLine(xMin, centerY - whiskerHeight/2, xMin, centerY + whiskerHeight/2);
        // Right cap (max)
        drawLine(xMax, centerY - whiskerHeight/2, xMax, centerY + whiskerHeight/2);

        // Box
        drawRect(xQ1, centerY - boxHeight/2, xQ3 - xQ1, boxHeight);

        // Median line
        drawLine(xMed, centerY - boxHeight/2, xMed, centerY + boxHeight/2, '#818cf8', 3);

        // Axis line
        const axisY = centerY + 60;
        drawLine(padding, axisY, width - padding, axisY, '#475569', 1);

        // Labels
        drawText(xMin, axisY + 20, formatNumber(min));
        if (!isFlat) {
            // Avoid overlapping labels if they are too close, but for a simple tool, we'll draw them all
            drawText(xQ1, axisY + 20, formatNumber(q1));
            drawText(xMed, centerY - boxHeight/2 - 10, formatNumber(median));
            drawText(xQ3, axisY + 20, formatNumber(q3));
        }
        drawText(xMax, axisY + 20, formatNumber(max));
    }

    function renderDotPlot(sortedData, min, max) {
        // Clear previous SVG contents
        dotSvg.innerHTML = '';

        const width = dotSvg.clientWidth || dotSvg.getBoundingClientRect().width;
        const height = 200;
        const padding = 50; // padding for text

        // X-axis scale
        const dataRange = max - min;
        
        // Handle edge case where min == max
        const isFlat = dataRange === 0;
        
        // Domain expansion for aesthetics (10% padding on each side)
        const displayMin = isFlat ? min - 1 : min - dataRange * 0.1;
        const displayMax = isFlat ? max + 1 : max + dataRange * 0.1;
        const displayRange = displayMax - displayMin;

        function scaleX(val) {
            return padding + ((val - displayMin) / displayRange) * (width - 2 * padding);
        }

        const svgNS = "http://www.w3.org/2000/svg";

        function drawLine(x1, y1, x2, y2, color = '#475569', strokeWidth = 1) {
            const line = document.createElementNS(svgNS, 'line');
            line.setAttribute('x1', x1);
            line.setAttribute('y1', y1);
            line.setAttribute('x2', x2);
            line.setAttribute('y2', y2);
            line.setAttribute('stroke', color);
            line.setAttribute('stroke-width', strokeWidth);
            dotSvg.appendChild(line);
        }

        function drawCircle(x, y, r, fill = '#38bdf8') {
            const circle = document.createElementNS(svgNS, 'circle');
            circle.setAttribute('cx', x);
            circle.setAttribute('cy', y);
            circle.setAttribute('r', r);
            circle.setAttribute('fill', fill);
            dotSvg.appendChild(circle);
        }

        function drawText(x, y, text, anchor = 'middle') {
            const t = document.createElementNS(svgNS, 'text');
            t.setAttribute('x', x);
            t.setAttribute('y', y);
            t.setAttribute('fill', '#f8fafc');
            t.setAttribute('font-size', '12px');
            t.setAttribute('font-family', 'Inter, sans-serif');
            t.setAttribute('text-anchor', anchor);
            t.textContent = text;
            dotSvg.appendChild(t);
        }

        // Axis line
        const axisY = height - 40;
        drawLine(padding, axisY, width - padding, axisY);

        // Count frequencies for stacking
        const counts = {};
        sortedData.forEach(val => {
            counts[val] = (counts[val] || 0) + 1;
        });

        const radius = 6;
        
        // Draw dots and labels for all numbers
        for (const [valStr, count] of Object.entries(counts)) {
            const val = parseFloat(valStr);
            const x = scaleX(val);
            
            // Draw the label on the x-axis for this specific number
            drawText(x, axisY + 20, formatNumber(val));
            
            for (let i = 0; i < count; i++) {
                // Stack dots upwards from the axis
                const y = axisY - radius - 2 - i * (radius * 2 + 2);
                drawCircle(x, y, radius);
            }
        }
    }

    // Handle window resize to redraw SVG properly
    window.addEventListener('resize', () => {
        if (!resultsSection.classList.contains('hidden')) {
            // Re-trigger click logic to re-render using existing input data
            calculateBtn.click();
        }
    });
});
