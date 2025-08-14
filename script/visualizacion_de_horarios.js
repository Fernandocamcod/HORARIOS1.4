// visualizacion_de_horarios.js

// Función para convertir HEX a RGB (necesaria para los colores)
function hexToRgb(hex) {
    const bigint = parseInt(hex.slice(1), 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return { r, g, b };
}

// Visualización del horario por curso, docente y campus
function mostrarHorarioCompleto() {
    const tipo = document.getElementById('visualizar-tipo').value;
    const elementoId = document.getElementById('visualizar-elemento').value;
    const horarioCompletoDiv = document.getElementById('horario-completo');
    horarioCompletoDiv.innerHTML = '';

    const diasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const horasDia = Object.keys(horasMap).map(Number).sort((a, b) => a - b);

    // Agrupar horarios por campus, asignando un valor por defecto si no está definido
    const horariosByCampus = { 1: [], 2: [] };
    horarios.forEach(h => {
        const campus = h.campus || (profesores.find(p => p.id === h.profesorId)?.campus || 1);
        if (horariosByCampus[campus]) {
            horariosByCampus[campus].push(h);
        }
    });

    // Iterar sobre cada campus
    for (const campus in horariosByCampus) {
        const campusHorarios = horariosByCampus[campus];

        const campusHeader = document.createElement('h3');
        campusHeader.className = 'main-horario-title';
        campusHeader.textContent = `Horario para Campus ${campus}`;
        horarioCompletoDiv.appendChild(campusHeader);

        let horariosAgrupados = {};
        if (tipo === 'curso') {
            const coursesToShow = elementoId ? [elementoId] : [...new Set(campusHorarios.map(h => h.curso))].sort((a, b) => {
                const getOrder = (curso) => {
                    const base = curso.replace(/ (A|B|C)$/, '');
                    const parallel = curso.match(/ (A|B|C)$/)?.[1] || '';
                    const baseIndex = cursosDisponibles.indexOf(base);
                    return baseIndex !== -1 ? baseIndex * 100 + (parallel.charCodeAt(0) || 0) : Infinity;
                };
                return getOrder(a) - getOrder(b);
            });
            coursesToShow.forEach(curso => {
                horariosAgrupados[curso] = campusHorarios.filter(h => h.curso === curso);
            });
        } else { // tipo === 'profesor'
            const profesoresInCampus = profesores.filter(p => p.campus === parseInt(campus));
            profesoresInCampus.forEach(profesor => {
                const horariosDelProfesor = campusHorarios.filter(h => h.profesorId === profesor.id);
                if (horariosDelProfesor.length > 0) {
                    horariosAgrupados[profesor.nombre] = horariosDelProfesor;
                }
            });
            const recesos = campusHorarios.filter(h => !h.profesorId && !h.materiaId);
            if (recesos.length > 0) {
                horariosAgrupados['Recesos'] = recesos;
            }
        }

        if (Object.keys(horariosAgrupados).length === 0) {
            const noDataMessage = document.createElement('p');
            noDataMessage.style.textAlign = 'center';
            noDataMessage.style.color = '#7f8c8d';
            noDataMessage.textContent = 'No hay horarios para mostrar en este campus.';
            horarioCompletoDiv.appendChild(noDataMessage);
            continue;
        }

        for (const groupKey in horariosAgrupados) {
            const groupHorarios = horariosAgrupados[groupKey];

            const groupHeader = document.createElement('div');
            groupHeader.className = 'curso-header';
            groupHeader.innerHTML = `<h4 class="curso-title">${groupKey}</h4>`;
            horarioCompletoDiv.appendChild(groupHeader);

            const table = document.createElement('table');
            table.className = 'horario-table';
            const thead = document.createElement('thead');
            const tbody = document.createElement('tbody');

            thead.innerHTML = '<tr><th>Hora</th>' + diasSemana.map(dia => `<th>${dia}</th>`).join('') + '</tr>';
            table.appendChild(thead);

            horasDia.forEach(horaNum => {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td class="horario-time">${horasMap[horaNum]}</td>`;

                diasSemana.forEach(dia => {
                    const td = document.createElement('td');
                    td.className = 'horario-cell';

                    const cellHorarios = groupHorarios.filter(h => h.dia === dia && h.hora === horaNum);
                    if (cellHorarios.length > 0) {
                        cellHorarios.forEach(h => {
                            const profesor = profesores.find(p => p.id === h.profesorId);
                            const materia = materias.find(m => m.id === h.materiaId);

                            const divContent = document.createElement('div');
                            divContent.className = 'horario-cell-content';
                            if (profesor && profesor.color) {
                                divContent.style.backgroundColor = profesor.color;
                                const rgb = hexToRgb(profesor.color);
                                divContent.style.color = (rgb && (rgb.r * 0.299 + rgb.g * 0.587 + rgb.b * 0.114) > 186) ? '#000000' : '#FFFFFF';
                            } else if (!profesor && !materia) {
                                divContent.style.backgroundColor = '#f1c40f';
                                divContent.style.color = '#000000';
                            }

                            divContent.innerHTML = `
                                <strong>${materia ? materia.nombre : 'Receso'}</strong><br>
                                ${profesor ? profesor.nombre : ''}<br>
                                ${h.curso}
                            `;
                            td.appendChild(divContent);
                        });
                    } else {
                        td.classList.add('empty');
                    }
                    tr.appendChild(td);
                });
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);
            horarioCompletoDiv.appendChild(table);
        }
    }

    if (Object.values(horariosByCampus).every(arr => arr.length === 0)) {
        const noDataMessage = document.createElement('p');
        noDataMessage.style.textAlign = 'center';
        noDataMessage.style.color = '#7f8c8d';
        noDataMessage.style.marginTop = '20px';
        noDataMessage.textContent = 'No hay horarios para mostrar.';
        horarioCompletoDiv.appendChild(noDataMessage);
    }
}

// Exportar a PDF
async function exportarPDF() {
    const { jsPDF } = window.jspdf;
    const horarioDiv = document.getElementById('horario-completo');
    const messageElement = document.getElementById('visualizacion-message');
    if (!horarioDiv || horarioDiv.children.length === 0) {
        mostrarMensaje(messageElement, 'No hay horario para exportar.', 'error');
        return;
    }
    try {
        const canvas = await html2canvas(horarioDiv, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const doc = new jsPDF('p', 'mm', 'a4');
        const imgWidth = 210;
        const imgHeight = canvas.height * imgWidth / canvas.width;
        doc.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
        doc.save('horario_escolar.pdf');
        mostrarMensaje(messageElement, 'Exportado a PDF exitosamente.', 'success');
    } catch (error) {
        console.error('Error en PDF:', error);
        mostrarMensaje(messageElement, 'Error al exportar a PDF.', 'error');
    }
}

// Exportar a Excel
function exportarExcel() {
    const data = [['ID', 'Docente', 'Materia', 'Curso', 'Día', 'Hora', 'Campus']];
    horarios.forEach(h => {
        const profesor = profesores.find(p => p.id === h.profesorId);
        const materia = materias.find(m => m.id === h.materiaId);
        data.push([h.id, profesor?.nombre || '', materia?.nombre || 'Receso', h.curso, h.dia, horasMap[h.hora], `Campus ${h.campus || 1}`]);
    });
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Horarios');
    XLSX.writeFile(wb, 'horario_escolar.xlsx');
}

// Exportar a Word
function exportarWord() {
    const horarioDiv = document.getElementById('horario-completo');
    const messageElement = document.getElementById('visualizacion-message');
    if (!horarioDiv || horarioDiv.children.length === 0) {
        mostrarMensaje(messageElement, 'No hay horario para exportar.', 'error');
        return;
    }
    const htmlContent = `
        <html>
            <head><style>
                table { border-collapse: collapse; width: 100%; }
                th, td { border: 1px solid #000; padding: 8px; text-align: left; }
                th { background-color: #ecf0f1; }
                h3 { font-size: 1.5em; }
            </style></head>
            <body>${horarioDiv.innerHTML}</body>
        </html>`;
    const blob = new Blob([htmlContent], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'horario_escolar.doc';
    a.click();
    URL.revokeObjectURL(a.href);
    mostrarMensaje(messageElement, 'Exportado a Word exitosamente.', 'success');
}