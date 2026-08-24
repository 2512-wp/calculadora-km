document.addEventListener('DOMContentLoaded', () => {
    // --- BASE DE DATOS LOCAL (JSON) ---
    const VEHICULOS_DB = [
        {
            id: 1,
            nombre: "FORTUNER",
            combustible: "Diésel",
            galones: 1,
            kilometrosReferencia: 34,
            mantenimiento: 0.55,
            depreciacion: 0.35,
            otrosCostos: 0.07,
            descripcion: "SUV 4x4, ideal para terrenos difíciles"
        },
        {
            id: 2,
            nombre: "SCION",
            combustible: "GAS SUPER",
            galones: 1,
            kilometrosReferencia: 32,
            mantenimiento: 0.45,
            depreciacion: 0.25,
            otrosCostos: 0.05,
            descripcion: "VEHICULO TIPO CAMIONETILLA"
        }
    ];

    // --- Referencias DOM ---
    const vehiculoSelect = document.getElementById('vehiculoSelect');
    const vehiculoResumen = document.getElementById('vehiculoResumen');
    const resVehNombre = document.getElementById('resVehNombre');
    const resVehCombustible = document.getElementById('resVehCombustible');
    const resVehConsumo = document.getElementById('resVehConsumo');
    const resVehMantenimiento = document.getElementById('resVehMantenimiento');
    const resVehDepreciacion = document.getElementById('resVehDepreciacion');
    const resVehOtros = document.getElementById('resVehOtros');
    const resVehCostosFijos = document.getElementById('resVehCostosFijos');

    const precioCombustible = document.getElementById('precioCombustible');
    const distancia = document.getElementById('distancia');
    const idaVuelta = document.getElementById('idaVuelta');
    const margen = document.getElementById('margen');
    const redondeo = document.getElementById('redondeo');
    const calcularBtn = document.getElementById('calcularBtn');
    const exportarPdfBtn = document.getElementById('exportarPdfBtn');
    const resultadosSection = document.getElementById('resultados-section');
    const totalCobrar = document.getElementById('totalCobrar');
    const mensaje = document.getElementById('mensaje');

    // Elementos de resultados
    const rKmTotales = document.getElementById('rKmTotales');
    const rConsumoKm = document.getElementById('rConsumoKm');
    const rCostoCombustibleKm = document.getElementById('rCostoCombustibleKm');
    const rCostosFijosKm = document.getElementById('rCostosFijosKm');
    const rCostoRealKm = document.getElementById('rCostoRealKm');
    const rTarifaKm = document.getElementById('rTarifaKm');
    const rTotalCombustible = document.getElementById('rTotalCombustible');
    const rTotalMantenimiento = document.getElementById('rTotalMantenimiento');
    const rTotalDepreciacion = document.getElementById('rTotalDepreciacion');
    const rTotalOtros = document.getElementById('rTotalOtros');
    const rMargen = document.getElementById('rMargen');
    const graficoDetalle = document.getElementById('graficoDetalle');

    let chartInstance = null;
    let ultimoCalculo = null;
    let vehiculoSeleccionado = null;

    // --- Cargar vehículos en el select ---
    function cargarVehiculos() {
        vehiculoSelect.innerHTML = '<option value="">-- Selecciona un vehículo --</option>';
        VEHICULOS_DB.forEach(v => {
            const option = document.createElement('option');
            option.value = v.id;
            option.textContent = `${v.nombre} (${v.combustible})`;
            vehiculoSelect.appendChild(option);
        });

        // Cargar último vehículo seleccionado desde localStorage
        const lastId = localStorage.getItem('lastVehicleId');
        if (lastId) {
            vehiculoSelect.value = lastId;
            if (lastId) {
                const vehiculo = VEHICULOS_DB.find(v => v.id === parseInt(lastId));
                if (vehiculo) {
                    mostrarResumenVehiculo(vehiculo);
                }
            }
        }
    }

    // --- Mostrar resumen del vehículo ---
    function mostrarResumenVehiculo(vehiculo) {
        vehiculoSeleccionado = vehiculo;
        const consumo = `${vehiculo.galones} gal / ${vehiculo.kilometrosReferencia} km`;
        const costosFijos = vehiculo.mantenimiento + vehiculo.depreciacion + vehiculo.otrosCostos;

        resVehNombre.textContent = vehiculo.nombre;
        resVehCombustible.textContent = vehiculo.combustible;
        resVehConsumo.textContent = consumo;
        resVehMantenimiento.textContent = `Q${vehiculo.mantenimiento.toFixed(2)}/km`;
        resVehDepreciacion.textContent = `Q${vehiculo.depreciacion.toFixed(2)}/km`;
        resVehOtros.textContent = `Q${vehiculo.otrosCostos.toFixed(2)}/km`;
        resVehCostosFijos.textContent = `Q${costosFijos.toFixed(2)}/km`;

        vehiculoResumen.style.display = 'block';
        localStorage.setItem('lastVehicleId', vehiculo.id);
    }

    // --- Evento cambio de vehículo ---
    vehiculoSelect.addEventListener('change', (e) => {
        const id = parseInt(e.target.value);
        if (id) {
            const vehiculo = VEHICULOS_DB.find(v => v.id === id);
            if (vehiculo) {
                mostrarResumenVehiculo(vehiculo);
                mostrarMensaje(`✅ Vehículo seleccionado: ${vehiculo.nombre}`, 'success');
            }
        } else {
            vehiculoResumen.style.display = 'none';
            vehiculoSeleccionado = null;
        }
    });

    // --- Mostrar mensajes ---
    function mostrarMensaje(texto, tipo = 'error') {
        mensaje.textContent = texto;
        mensaje.className = 'mensaje ' + tipo;
        mensaje.style.display = 'block';
        setTimeout(() => {
            mensaje.style.display = 'none';
        }, 5000);
    }

    // --- Validar campos ---
    function validarCampos() {
        if (!vehiculoSeleccionado) {
            mostrarMensaje('⚠️ Por favor, selecciona un vehículo.', 'error');
            return false;
        }

        const dist = parseFloat(distancia.value);
        const precio = parseFloat(precioCombustible.value);
        const marg = parseFloat(margen.value);

        if (isNaN(dist) || dist <= 0) {
            mostrarMensaje('⚠️ La distancia debe ser mayor a 0.', 'error');
            return false;
        }
        if (isNaN(precio) || precio <= 0) {
            mostrarMensaje('⚠️ Ingresa un precio de combustible válido.', 'error');
            return false;
        }
        if (isNaN(marg) || marg < 0) {
            mostrarMensaje('⚠️ El margen no puede ser negativo.', 'error');
            return false;
        }
        return true;
    }

    // --- Función de redondeo ---
    function aplicarRedondeo(valor, opcion) {
        if (opcion === 0) return valor;
        return Math.round(valor / opcion) * opcion;
    }

    // --- Calcular ---
    function calcular() {
        if (!validarCampos()) return;

        const v = vehiculoSeleccionado;
        const precio = parseFloat(precioCombustible.value);
        const dist = parseFloat(distancia.value);
        const ida = idaVuelta.checked;
        const marg = parseFloat(margen.value);
        const redondeoOpt = parseInt(redondeo.value);

        // Cálculos
        const kmTotales = ida ? dist * 2 : dist;
        const consumoPorKm = v.galones / v.kilometrosReferencia;
        const costoCombustibleKm = consumoPorKm * precio;
        const costosFijosKm = v.mantenimiento + v.depreciacion + v.otrosCostos;
        const costoRealKm = costoCombustibleKm + costosFijosKm;
        let tarifaKm = costoRealKm * (1 + marg / 100);
        const tarifaKmRedondeada = aplicarRedondeo(tarifaKm, redondeoOpt);
        const totalDesplazamiento = kmTotales * tarifaKmRedondeada;
        const totalCombustible = costoCombustibleKm * kmTotales;
        const totalMantenimiento = v.mantenimiento * kmTotales;
        const totalDepreciacion = v.depreciacion * kmTotales;
        const totalOtros = v.otrosCostos * kmTotales;
        const ganancia = totalDesplazamiento - (totalCombustible + totalMantenimiento + totalDepreciacion + totalOtros);

        // Guardar para PDF
        ultimoCalculo = {
            vehiculo: v.nombre,
            combustible: v.combustible,
            precioCombustible: precio,
            distancia: dist,
            idaVuelta: ida,
            kmTotales,
            consumoPorKm,
            costoCombustibleKm,
            costosFijosKm,
            costoRealKm,
            tarifaKm: tarifaKmRedondeada,
            totalCombustible,
            totalMantenimiento,
            totalDepreciacion,
            totalOtros,
            ganancia,
            totalDesplazamiento,
            redondeoOpt,
            margen: marg,
            mantenimientoKm: v.mantenimiento,
            depreciacionKm: v.depreciacion,
            otrosKm: v.otrosCostos,
            galones: v.galones,
            kmReferencia: v.kilometrosReferencia
        };

        // Mostrar resultados
        mostrarResultados(ultimoCalculo);
        mostrarGrafico(ultimoCalculo);
        resultadosSection.style.display = 'block';
        resultadosSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function mostrarResultados(data) {
        const fmt = (v) => 'Q' + v.toFixed(2);
        const fmtNum = (v) => v.toFixed(4);

        totalCobrar.textContent = fmt(data.totalDesplazamiento);
        rKmTotales.textContent = data.kmTotales.toFixed(1) + ' km';
        rConsumoKm.textContent = fmtNum(data.consumoPorKm) + ' gal/km';
        rCostoCombustibleKm.textContent = fmt(data.costoCombustibleKm);
        rCostosFijosKm.textContent = fmt(data.costosFijosKm);
        rCostoRealKm.textContent = fmt(data.costoRealKm);
        rTarifaKm.textContent = fmt(data.tarifaKm);
        rTotalCombustible.textContent = fmt(data.totalCombustible);
        rTotalMantenimiento.textContent = fmt(data.totalMantenimiento);
        rTotalDepreciacion.textContent = fmt(data.totalDepreciacion);
        rTotalOtros.textContent = fmt(data.totalOtros);
        rMargen.textContent = fmt(data.ganancia);
    }

    // --- Gráfico ---
    function mostrarGrafico(data) {
        const ctx = document.getElementById('graficoCanvas').getContext('2d');

        const valores = [
            data.totalCombustible,
            data.totalMantenimiento,
            data.totalDepreciacion,
            data.totalOtros,
            data.ganancia
        ];
        const labels = ['Combustible', 'Mantenimiento', 'Depreciación', 'Otros', 'Margen'];
        const colores = ['#f97316', '#3b82f6', '#8b5cf6', '#06b6d4', '#22c55e'];

        if (chartInstance) {
            chartInstance.destroy();
        }

        chartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: valores,
                    backgroundColor: colores,
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let total = context.dataset.data.reduce((a, b) => a + b, 0);
                                let percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) : 0;
                                return 'Q' + context.parsed.toFixed(2) + ' (' + percentage + '%)';
                            }
                        }
                    }
                }
            }
        });

        // Detalle en tarjeta
        graficoDetalle.innerHTML = '';
        labels.forEach((label, i) => {
            const div = document.createElement('div');
            div.className = 'detalle-item';
            div.innerHTML = `
                <span>
                    <span class="color-indicator" style="background:${colores[i]}"></span>
                    ${label}
                </span>
                <span>Q${valores[i].toFixed(2)}</span>
            `;
            graficoDetalle.appendChild(div);
        });
    }

    // --- Exportar PDF ---
    function exportarPDF() {
        if (!ultimoCalculo) {
            mostrarMensaje('⚠️ Primero debes realizar un cálculo.', 'error');
            return;
        }

        const d = ultimoCalculo;
        const fecha = new Date().toLocaleString('es-GT', {
            dateStyle: 'medium',
            timeStyle: 'short'
        });

        // Crear contenido para PDF
        const pdfContent = document.createElement('div');
        pdfContent.style.fontFamily = 'Arial, sans-serif';
        pdfContent.style.padding = '30px';
        pdfContent.style.maxWidth = '700px';
        pdfContent.style.margin = 'auto';
        pdfContent.style.background = '#fff';
        pdfContent.innerHTML = `
            <h1 style="color:#0f3460; border-bottom:3px solid #0f3460; padding-bottom:10px;">Resumen de desplazamiento</h1>
            <p><strong>Fecha:</strong> ${fecha}</p>
            <hr style="margin:16px 0;" />
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px 20px;">
                <p><strong>Vehículo:</strong> ${d.vehiculo}</p>
                <p><strong>Combustible:</strong> ${d.combustible}</p>
                <p><strong>Precio combustible:</strong> Q${d.precioCombustible.toFixed(2)}</p>
                <p><strong>Distancia:</strong> ${d.distancia} km</p>
                <p><strong>Ida y vuelta:</strong> ${d.idaVuelta ? 'Sí' : 'No'}</p>
                <p><strong>Kilómetros totales:</strong> ${d.kmTotales.toFixed(1)} km</p>
                <p><strong>Consumo:</strong> ${d.consumoPorKm.toFixed(4)} gal/km</p>
                <p><strong>Costo combustible/km:</strong> Q${d.costoCombustibleKm.toFixed(4)}</p>
                <p><strong>Mantenimiento:</strong> Q${d.totalMantenimiento.toFixed(2)}</p>
                <p><strong>Depreciación:</strong> Q${d.totalDepreciacion.toFixed(2)}</p>
                <p><strong>Otros costos:</strong> Q${d.totalOtros.toFixed(2)}</p>
                <p><strong>Costo real/km:</strong> Q${d.costoRealKm.toFixed(4)}</p>
                <p><strong>Tarifa sugerida/km:</strong> Q${d.tarifaKm.toFixed(2)}</p>
                <p><strong>Margen:</strong> ${d.margen}%</p>
            </div>
            <hr style="margin:16px 0;" />
            <h2 style="color:#0f3460; text-align:center; font-size:2rem;">TOTAL A COBRAR: Q${d.totalDesplazamiento.toFixed(2)}</h2>
            <p style="text-align:center; font-size:0.8rem; color:#777; margin-top:20px;">Documento generado automáticamente</p>
        `;

        // Capturar el gráfico como imagen
        const canvas = document.getElementById('graficoCanvas');
        const imgData = canvas.toDataURL('image/png');
        const img = document.createElement('img');
        img.src = imgData;
        img.style.maxWidth = '300px';
        img.style.display = 'block';
        img.style.margin = '20px auto';
        pdfContent.appendChild(img);

        // Generar PDF
        const opt = {
            margin: [0.7, 0.7, 0.7, 0.7],
            filename: 'Resumen_Desplazamiento.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().set(opt).from(pdfContent).save();
    }

    // --- Event Listeners ---
    calcularBtn.addEventListener('click', calcular);
    exportarPdfBtn.addEventListener('click', exportarPDF);

    // Enter para calcular
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const active = document.activeElement;
            if (active && active.closest('.card')) {
                calcular();
            }
        }
    });

    // --- Inicializar ---
    cargarVehiculos();

    console.log('🚗 Calculadora de Desplazamiento cargada correctamente.');
    console.log('📌 Vehículos disponibles:', VEHICULOS_DB);
    console.log('💾 La selección de vehículo se guarda automáticamente en localStorage.');
});
