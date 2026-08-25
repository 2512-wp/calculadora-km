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
            kmReferencia: v.kilometrosReferencia,
            fecha: new Date().toLocaleString('es-GT', {
                dateStyle: 'medium',
                timeStyle: 'short'
            })
        };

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

    // --- EXPORTAR PDF - CAPTURANDO HTML COMPLETO ---
    function exportarPDF() {
        if (!ultimoCalculo) {
            mostrarMensaje('⚠️ Primero debes realizar un cálculo.', 'error');
            return;
        }

        mostrarMensaje('📄 Generando PDF, por favor espera...', 'success');

        // Crear un contenedor para el PDF con todo el contenido
        const pdfContainer = document.createElement('div');
        pdfContainer.id = 'pdfContainer';
        pdfContainer.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            background: white;
            padding: 40px 50px;
            font-family: 'Segoe UI', Arial, sans-serif;
            z-index: 9999;
            box-sizing: border-box;
            max-width: 800px;
            margin: 0 auto;
        `;
        document.body.appendChild(pdfContainer);

        const d = ultimoCalculo;

        // Construir el HTML del PDF
        pdfContainer.innerHTML = `
            <div style="max-width: 750px; margin: 0 auto;">
                <h1 style="color: #0f3460; border-bottom: 3px solid #0f3460; padding-bottom: 12px; text-align: center; font-size: 24px;">
                    🚗 Resumen de Desplazamiento
                </h1>
                <p style="text-align: center; color: #555; margin-bottom: 20px;">
                    <strong>Fecha:</strong> ${d.fecha}
                </p>

                <div style="background: #f8f9fc; padding: 15px 20px; border-radius: 10px; margin-bottom: 20px; border: 1px solid #e9edf2;">
                    <h3 style="color: #0f3460; margin: 0 0 10px 0; font-size: 16px;">📋 Datos del Vehículo</h3>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px 20px; font-size: 14px;">
                        <p><strong>Vehículo:</strong> ${d.vehiculo}</p>
                        <p><strong>Combustible:</strong> ${d.combustible}</p>
                        <p><strong>Consumo:</strong> ${d.galones} gal / ${d.kmReferencia} km</p>
                        <p><strong>Mantenimiento:</strong> Q${d.mantenimientoKm.toFixed(2)}/km</p>
                        <p><strong>Depreciación:</strong> Q${d.depreciacionKm.toFixed(2)}/km</p>
                        <p><strong>Otros costos:</strong> Q${d.otrosKm.toFixed(2)}/km</p>
                    </div>
                </div>

                <div style="background: #f8f9fc; padding: 15px 20px; border-radius: 10px; margin-bottom: 20px; border: 1px solid #e9edf2;">
                    <h3 style="color: #0f3460; margin: 0 0 10px 0; font-size: 16px;">📊 Datos del Servicio</h3>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px 20px; font-size: 14px;">
                        <p><strong>Precio combustible:</strong> Q${d.precioCombustible.toFixed(2)}</p>
                        <p><strong>Distancia:</strong> ${d.distancia} km</p>
                        <p><strong>Ida y vuelta:</strong> ${d.idaVuelta ? 'Sí' : 'No'}</p>
                        <p><strong>Margen:</strong> ${d.margen}%</p>
                        <p><strong>Redondeo:</strong> ${d.redondeoOpt === 0 ? 'Sin redondeo' : `Q${d.redondeoOpt}`}</p>
                    </div>
                </div>

                <div style="background: #f8f9fc; padding: 15px 20px; border-radius: 10px; margin-bottom: 20px; border: 1px solid #e9edf2;">
                    <h3 style="color: #0f3460; margin: 0 0 10px 0; font-size: 16px;">💰 Desglose de Costos</h3>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px 20px; font-size: 14px;">
                        <p><strong>Kilómetros totales:</strong> ${d.kmTotales.toFixed(1)} km</p>
                        <p><strong>Consumo por km:</strong> ${d.consumoPorKm.toFixed(4)} gal/km</p>
                        <p><strong>Costo combustible/km:</strong> Q${d.costoCombustibleKm.toFixed(4)}</p>
                        <p><strong>Costos fijos/km:</strong> Q${d.costosFijosKm.toFixed(4)}</p>
                        <p><strong>Costo real/km:</strong> Q${d.costoRealKm.toFixed(4)}</p>
                        <p><strong>Tarifa sugerida/km:</strong> Q${d.tarifaKm.toFixed(2)}</p>
                        <p><strong>Costo total combustible:</strong> Q${d.totalCombustible.toFixed(2)}</p>
                        <p><strong>Costo total mantenimiento:</strong> Q${d.totalMantenimiento.toFixed(2)}</p>
                        <p><strong>Costo total depreciación:</strong> Q${d.totalDepreciacion.toFixed(2)}</p>
                        <p><strong>Otros costos totales:</strong> Q${d.totalOtros.toFixed(2)}</p>
                        <p><strong>Margen/Ganancia:</strong> Q${d.ganancia.toFixed(2)}</p>
                    </div>
                </div>

                <div style="background: linear-gradient(135deg, #0f3460, #1a4a7a); color: white; padding: 20px; border-radius: 12px; text-align: center; margin-bottom: 20px;">
                    <p style="margin: 0; font-size: 16px; opacity: 0.9;">TOTAL A COBRAR POR DESPLAZAMIENTO</p>
                    <p style="margin: 5px 0 0 0; font-size: 36px; font-weight: 700;">Q${d.totalDesplazamiento.toFixed(2)}</p>
                </div>

                <div style="text-align: center; margin: 20px 0;">
                    <canvas id="pdfChart" style="max-width: 280px; max-height: 280px; margin: 0 auto;"></canvas>
                </div>

                <p style="text-align: center; color: #999; font-size: 11px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
                    Documento generado automáticamente por Calculadora de Desplazamiento
                </p>
            </div>
        `;

        // Crear gráfico en el PDF
        const ctxPdf = document.getElementById('pdfChart').getContext('2d');
        const valores = [
            d.totalCombustible,
            d.totalMantenimiento,
            d.totalDepreciacion,
            d.totalOtros,
            d.ganancia
        ];
        const labels = ['Combustible', 'Mantenimiento', 'Depreciación', 'Otros', 'Margen'];
        const colores = ['#f97316', '#3b82f6', '#8b5cf6', '#06b6d4', '#22c55e'];

        new Chart(ctxPdf, {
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
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            font: { size: 10 },
                            padding: 10
                        }
                    }
                }
            }
        });

        // Esperar a que el gráfico se renderice
        setTimeout(() => {
            // Usar html2canvas para capturar el contenedor
            html2canvas(pdfContainer, {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff',
                width: 800,
                logging: false
            }).then((canvas) => {
                const imgData = canvas.toDataURL('image/jpeg', 0.95);
                const { jsPDF } = window.jspdf;

                const pdf = new jsPDF({
                    unit: 'px',
                    format: [canvas.width * 0.75, canvas.height * 0.75],
                    orientation: canvas.width > canvas.height ? 'landscape' : 'portrait'
                });

                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

                pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
                pdf.save(`Resumen_Desplazamiento_${new Date().toISOString().slice(0,10)}.pdf`);

                // Limpiar
                document.body.removeChild(pdfContainer);
                mostrarMensaje('✅ PDF generado correctamente', 'success');
            }).catch((err) => {
                console.error('Error al generar PDF:', err);
                document.body.removeChild(pdfContainer);
                mostrarMensaje('❌ Error al generar el PDF. Revisa la consola.', 'error');
            });
        }, 1500);
    }

    // --- Event Listeners ---
    calcularBtn.addEventListener('click', calcular);
    exportarPdfBtn.addEventListener('click', exportarPDF);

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
});
