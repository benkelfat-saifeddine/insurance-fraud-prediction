
document.addEventListener("DOMContentLoaded", () => {

    // ==================================================
    // 1. ORIGINAL SCI-FI BACKGROUND EFFECTS
    // ==================================================

    const canvas = document.getElementById("particle-canvas");

    if (canvas) {
        const ctx = canvas.getContext("2d");

        let width = 0;
        let height = 0;
        let particles = [];
        let animationFrame;

        const mouse = {
            x: -1000,
            y: -1000,
            radius: 230,
            active: false
        };

        const colors = [
            "32, 217, 245",
            "22, 140, 255",
            "75, 160, 255"
        ];

        function resizeCanvas() {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);

            width = window.innerWidth;
            height = window.innerHeight;

            canvas.width = width * ratio;
            canvas.height = height * ratio;

            canvas.style.width = width + "px";
            canvas.style.height = height + "px";

            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

            const count = Math.min(
                Math.floor((width * height) / 7500),
                180
            );

            particles = Array.from(
                { length: count },
                () => createParticle()
            );
        }

        function createParticle() {
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.8,
                vy: (Math.random() - 0.5) * 0.8,
                radius: Math.random() * 2.1 + 0.8,
                color: colors[Math.floor(Math.random() * colors.length)],
                phase: Math.random() * Math.PI * 2
            };
        }

        window.addEventListener("resize", resizeCanvas);

        window.addEventListener("mousemove", (event) => {
            mouse.x = event.clientX;
            mouse.y = event.clientY;
            mouse.active = true;
        });

        window.addEventListener("mouseout", (event) => {
            if (!event.relatedTarget) {
                mouse.active = false;
            }
        });

        window.addEventListener("touchmove", (event) => {
            if (event.touches.length > 0) {
                mouse.x = event.touches[0].clientX;
                mouse.y = event.touches[0].clientY;
                mouse.active = true;
            }
        }, { passive: true });

        window.addEventListener("touchend", () => {
            mouse.active = false;
        });

        const radar = {
            x: 0,
            y: 0,
            radius: 0,
            maxRadius: 420,
            speed: 1.4
        };

        function drawRadar(time) {
            radar.x = width * 0.5;
            radar.y = height * 0.5;

            radar.radius = (time * radar.speed / 20) % radar.maxRadius;

            for (let i = 0; i < 3; i++) {
                const radius =
                    (radar.radius + i * 140) % radar.maxRadius;

                const opacity =
                    0.15 * (1 - radius / radar.maxRadius);

                ctx.beginPath();
                ctx.arc(radar.x, radar.y, radius, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(32, 217, 245, ${opacity})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }

            const angle = (time / 3000) % (Math.PI * 2);

            const gradient = ctx.createConicGradient(
                angle,
                radar.x,
                radar.y
            );

            gradient.addColorStop(0, "rgba(32, 217, 245, 0.16)");
            gradient.addColorStop(0.15, "rgba(32, 217, 245, 0.04)");
            gradient.addColorStop(0.2, "rgba(32, 217, 245, 0)");

            ctx.beginPath();
            ctx.moveTo(radar.x, radar.y);

            ctx.arc(
                radar.x,
                radar.y,
                radar.maxRadius,
                angle - 0.2,
                angle
            );

            ctx.closePath();
            ctx.fillStyle = gradient;
            ctx.fill();
        }

        function drawParticles(time) {
            particles.forEach((p, index) => {
                p.phase += 0.015;

                p.x += p.vx + Math.sin(p.phase) * 0.12;
                p.y += p.vy + Math.cos(p.phase) * 0.12;

                if (p.x < -10) p.x = width + 10;
                if (p.x > width + 10) p.x = -10;
                if (p.y < -10) p.y = height + 10;
                if (p.y > height + 10) p.y = -10;

                if (mouse.active) {
                    const dx = p.x - mouse.x;
                    const dy = p.y - mouse.y;

                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < mouse.radius && distance > 0) {
                        const force =
                            (mouse.radius - distance) / mouse.radius;

                        p.x += (dx / distance) * force * 3.5;
                        p.y += (dy / distance) * force * 3.5;
                    }
                }

                const glow = 0.65 + Math.sin(time / 500 + index) * 0.25;

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius + 4, 0, Math.PI * 2);

                ctx.fillStyle = `rgba(${p.color}, ${glow * 0.08})`;
                ctx.fill();

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);

                ctx.fillStyle = `rgba(${p.color}, ${glow})`;
                ctx.shadowBlur = 15;
                ctx.shadowColor = `rgba(${p.color}, 0.8)`;
                ctx.fill();

                ctx.shadowBlur = 0;
            });
        }

        function drawConnections() {
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const a = particles[i];
                    const b = particles[j];

                    const dx = a.x - b.x;
                    const dy = a.y - b.y;

                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < 145) {
                        const opacity = 0.25 * (1 - distance / 145);

                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);

                        ctx.strokeStyle =
                            `rgba(32, 180, 245, ${opacity})`;

                        ctx.lineWidth = 0.8;
                        ctx.stroke();
                    }
                }
            }
        }

        function drawMouseEffect() {
            if (!mouse.active) return;

            const gradient = ctx.createRadialGradient(
                mouse.x, mouse.y, 0,
                mouse.x, mouse.y, mouse.radius
            );

            gradient.addColorStop(0, "rgba(32, 217, 245, 0.09)");
            gradient.addColorStop(0.5, "rgba(22, 140, 255, 0.035)");
            gradient.addColorStop(1, "rgba(22, 140, 255, 0)");

            ctx.beginPath();
            ctx.arc(mouse.x, mouse.y, mouse.radius, 0, Math.PI * 2);
            ctx.fillStyle = gradient;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(mouse.x, mouse.y, 5, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(32, 217, 245, 0.7)";
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        function animate(time = 0) {
            ctx.clearRect(0, 0, width, height);

            drawRadar(time);
            drawConnections();
            drawParticles(time);
            drawMouseEffect();

            animationFrame = requestAnimationFrame(animate);
        }

        resizeCanvas();
        animate();

        window.addEventListener("beforeunload", () => {
            cancelAnimationFrame(animationFrame);
        });
    }


    // ==================================================
    // 2. READ REAL DATA FROM FLASK
    // ==================================================

    function readJSON(elementId, fallback) {
        const element = document.getElementById(elementId);

        if (!element) return fallback;

        try {
            return JSON.parse(element.textContent);
        } catch (error) {
            console.error("Could not read chart data:", error);
            return fallback;
        }
    }

    const distribution = readJSON("distribution-data", {
        fraud: 0,
        not_fraud: 0
    });

    const trend = readJSON("trend-data", []);


    // ==================================================
    // 3. PREDICTION DISTRIBUTION DOUGHNUT CHART
    // ==================================================

    const predictionCanvas =
        document.getElementById("predictionChart");

    if (predictionCanvas) {

        if (typeof Chart !== "undefined") {

            const fraudCount = Number(distribution.fraud) || 0;
            const notFraudCount = Number(distribution.not_fraud) || 0;

            new Chart(predictionCanvas, {
                type: "doughnut",

                data: {
                    labels: ["Fraud", "Not fraud"],

                    datasets: [{
                        data: [fraudCount, notFraudCount],

                        backgroundColor: [
                            "#ff5470",
                            "#20d9f5"
                        ],

                        borderColor: "#101827",
                        borderWidth: 4,

                        hoverOffset: 12
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "72%",

                    plugins: {
                        legend: {
                            position: "bottom",

                            labels: {
                                color: "#d5e7f5",
                                padding: 20,
                                usePointStyle: true
                            }
                        },

                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return `${context.label}: ${context.raw}`;
                                }
                            }
                        }
                    }
                }
            });

        } else {
            predictionCanvas.parentElement.textContent =
                "Charts unavailable. Check your internet connection.";
        }
    }


    // ==================================================
    // 4. DAILY PREDICTION TREND LINE CHART
    // ==================================================

    const trendCanvas = document.getElementById("trendChart");

    if (trendCanvas) {

        if (typeof Chart !== "undefined") {

            const labels = trend.map(item => item.date);

            const fraudValues = trend.map(
                item => Number(item.fraud) || 0
            );

            const notFraudValues = trend.map(
                item => Number(item.not_fraud) || 0
            );

            new Chart(trendCanvas, {
                type: "line",

                data: {
                    labels: labels,

                    datasets: [
                        {
                            label: "Fraud",
                            data: fraudValues,
                            borderColor: "#ff5470",
                            backgroundColor: "rgba(255, 84, 112, 0.12)",
                            fill: true,
                            tension: 0.4,
                            pointRadius: 4,
                            pointHoverRadius: 7
                        },

                        {
                            label: "Not fraud",
                            data: notFraudValues,
                            borderColor: "#20d9f5",
                            backgroundColor: "rgba(32, 217, 245, 0.08)",
                            fill: true,
                            tension: 0.4,
                            pointRadius: 4,
                            pointHoverRadius: 7
                        }
                    ]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false,

                    interaction: {
                        intersect: false,
                        mode: "index"
                    },

                    plugins: {
                        legend: {
                            position: "bottom",

                            labels: {
                                color: "#d5e7f5",
                                padding: 20,
                                usePointStyle: true
                            }
                        }
                    },

                    scales: {
                        x: {
                            ticks: {
                                color: "#9db4c8"
                            },

                            grid: {
                                color: "rgba(150, 190, 220, 0.08)"
                            }
                        },

                        y: {
                            beginAtZero: true,

                            ticks: {
                                color: "#9db4c8",
                                precision: 0
                            },

                            grid: {
                                color: "rgba(150, 190, 220, 0.08)"
                            }
                        }
                    }
                }
            });

        } else {
            trendCanvas.parentElement.textContent =
                "Charts unavailable. Check your internet connection.";
        }
    }


    // ==================================================
    // 5. SMART SEARCH, FILTERS AND SORTING
    // ==================================================

    const tableBody = document.getElementById("predictionTableBody");

    if (tableBody) {

        const searchInput = document.getElementById("recordSearch");
        const filterSelect = document.getElementById("recordFilter");
        const sortSelect = document.getElementById("recordSort");

        const recordsCount = document.getElementById("recordsCount");
        const noRecords = document.getElementById("noFilteredRecords");

        const tableWrap = document.querySelector(
            "#predictionTable"
        ).closest(".table-wrap");

        const originalRows = Array.from(
            tableBody.querySelectorAll("tr")
        );

        function updateRecords() {

            const searchValue =
                searchInput.value.trim().toLowerCase();

            const filterValue = filterSelect.value;
            const sortValue = sortSelect.value;

            let visibleRows = originalRows.filter(row => {

                const id = row.dataset.id.toLowerCase();
                const status = row.dataset.status;
                const prediction = row.dataset.prediction;

                const matchesSearch = id.includes(searchValue);

                let matchesFilter = true;

                if (filterValue === "failed") {
                    matchesFilter = status === "failed";
                } else if (filterValue === "Fraud") {
                    matchesFilter =
                        status === "success" &&
                        prediction === "Fraud";
                } else if (filterValue === "Not fraud") {
                    matchesFilter =
                        status === "success" &&
                        prediction === "Not fraud";
                }

                return matchesSearch && matchesFilter;
            });

            // Sort visible records

            visibleRows.sort((a, b) => {

                const idA = Number(a.dataset.id);
                const idB = Number(b.dataset.id);

                const probabilityA =
                    Number(a.dataset.probability);

                const probabilityB =
                    Number(b.dataset.probability);

                if (sortValue === "oldest") {
                    return idA - idB;
                }

                if (sortValue === "highest") {
                    return probabilityB - probabilityA;
                }

                if (sortValue === "lowest") {
                    return probabilityA - probabilityB;
                }

                // Default: newest first
                return idB - idA;
            });

            // Rebuild table using the existing rows

            tableBody.replaceChildren(...visibleRows);

            // Update count

            recordsCount.textContent =
                `Showing ${visibleRows.length} of ${originalRows.length} records`;

            // Empty state

            const hasResults = visibleRows.length > 0;

            noRecords.hidden = hasResults;
            tableWrap.hidden = !hasResults;
        }

        searchInput.addEventListener("input", updateRecords);

        filterSelect.addEventListener("change", updateRecords);

        sortSelect.addEventListener("change", updateRecords);

        updateRecords();
    }

});
