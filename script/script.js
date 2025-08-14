// script.js

// Variables globales
let profesores = [];
let materias = [];
let horarios = [];
let nextProfesorId = 1;
let nextMateriaId = 1;
let nextHorarioId = 1;
let profesorEditando = null;
let isTableCollapsed = false;

// Mapeo de horas a rangos de tiempo
const horasMap = {
    1: "7:15 - 8:05",
    2: "8:05 - 8:45",
    3: "8:45 - 9:25",
    4: "9:25 - 10:05",
    5: "10:05 - 10:45",
    6: "10:45 - 11:25",
    7: "11:25 - 12:05",
    8: "12:05 - 12:45",
    9: "12:45 - 13:25"
};

// Cursos disponibles
const cursosDisponibles = [
    "Inicial 1", "Inicial 2",
    "1ro EGB", "2do EGB", "3ro EGB", "4to EGB", "5to EGB", "6to EGB",
    "7mo EGB", "8vo EGB", "9no EGB", "10mo EGB",
    "1ro BGU", "2do BGU", "3ro BGU"
];

// Función para generar un color hexadecimal aleatorio
function generarColorAleatorio() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}

// Función para cargar datos guardados
function cargarDatosGuardados() {
    try {
        const datosGuardados = localStorage.getItem('horarioEscolarData');
        if (datosGuardados) {
            const datos = JSON.parse(datosGuardados);
            profesores = datos.profesores || [];
            materias = datos.materias || [];
            horarios = datos.horarios || [];
            nextProfesorId = datos.nextProfesorId || (profesores.length > 0 ? Math.max(...profesores.map(p => p.id)) + 1 : 1);
            nextMateriaId = datos.nextMateriaId || (materias.length > 0 ? Math.max(...materias.map(m => m.id)) + 1 : 1);
            nextHorarioId = datos.nextHorarioId || (horarios.length > 0 ? Math.max(...horarios.map(h => h.id)) + 1 : 1);
        }
    } catch (error) {
        console.error('Error al cargar datos:', error);
        mostrarMensaje(document.getElementById('horario-message'), 'Error al cargar los datos.', 'error');
    }
}

// Función para guardar datos
function guardarDatos() {
    try {
        const data = {
            profesores: profesores,
            materias: materias,
            horarios: horarios,
            nextProfesorId: nextProfesorId,
            nextMateriaId: nextMateriaId,
            nextHorarioId: nextHorarioId
        };
        localStorage.setItem('horarioEscolarData', JSON.stringify(data));
    } catch (error) {
        console.error('Error al guardar en localStorage:', error);
        mostrarMensaje(document.getElementById('horario-message'), 'Error al guardar los datos.', 'error');
    }
}

// Función para mostrar mensajes
function mostrarMensaje(elemento, mensaje, tipo) {
    elemento.innerHTML = mensaje;
    elemento.className = `${tipo}-message`;
    elemento.style.display = 'block';
    setTimeout(() => {
        elemento.style.display = 'none';
    }, 3000);
}

// Actualizar tabla de profesores
function actualizarTablaProfesores() {
    const tbody = document.getElementById('lista-profesores');
    tbody.innerHTML = '';
    profesores.forEach(profesor => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${profesor.id}</td>
            <td>${profesor.nombre}</td>
            <td>${profesor.horasSemanales}</td>
            <td>Campus ${profesor.campus}</td>
            <td style="background-color: ${profesor.color}; width: 20px;"></td>
            <td>
                <button class="btn-editar" data-id="${profesor.id}">Editar</button>
                <button class="btn-eliminar" data-id="${profesor.id}">Eliminar</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
    document.querySelectorAll('.btn-eliminar').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            eliminarProfesor(id);
        });
    });
    document.querySelectorAll('.btn-editar').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            editarProfesor(id);
        });
    });
}

// Actualizar tabla de materias
function actualizarTablaMaterias() {
    const tbody = document.getElementById('lista-materias');
    tbody.innerHTML = '';
    materias.forEach(materia => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${materia.id}</td>
            <td>${materia.nombre}</td>
            <td>${materia.codigo}</td>
            <td>${materia.horas}</td>
            <td>
                <button class="btn-eliminar" data-id="${materia.id}">Eliminar</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
    document.querySelectorAll('.btn-eliminar').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            eliminarMateria(id);
        });
    });
}

// Actualizar tabla de horarios con filtros
function actualizarTablaHorarios() {
    const tbody = document.getElementById('lista-horarios');
    const filtroAnio = document.getElementById('filtro-anio').value;
    const filtroCampus = document.getElementById('filtro-campus').value;

    tbody.innerHTML = '';
    const horariosFiltrados = horarios.filter(horario => {
        const profesor = profesores.find(p => p.id === horario.profesorId);
        const cursoBase = horario.curso.replace(/ (A|B|C)$/, '');
        const cursoMatch = !filtroAnio || cursoBase === filtroAnio || (filtroAnio === '' && !horario.curso.includes('EGB') && !horario.curso.includes('BGU'));
        const campusMatch = !filtroCampus || (profesor && profesor.campus === parseInt(filtroCampus));
        return cursoMatch && campusMatch;
    });

    horariosFiltrados.forEach(horario => {
        const profesor = profesores.find(p => p.id === horario.profesorId);
        const materia = materias.find(m => m.id === horario.materiaId);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${horario.id}</td>
            <td>${profesor ? profesor.nombre : 'Desconocido'}</td>
            <td>${materia ? materia.nombre : 'Receso'}</td>
            <td>${horario.curso}</td>
            <td>${horario.dia}</td>
            <td>${horasMap[horario.hora]}</td>
            <td>${profesor ? `Campus ${profesor.campus}` : 'N/A'}</td>
            <td>
                <button class="btn-eliminar-horario" data-id="${horario.id}">Eliminar</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
    document.querySelectorAll('.btn-eliminar-horario').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            eliminarHorario(id);
        });
    });
    toggleTableDisplay();
}

// Actualizar selects
function actualizarSelects() {
    actualizarSelectProfesores();
    actualizarSelectMaterias();
    actualizarSelectVisualizacion();
}

function actualizarSelectProfesores() {
    const select = document.getElementById('horario-profesor');
    while (select.options.length > 1) select.remove(1);
    profesores.forEach(profesor => {
        const option = document.createElement('option');
        option.value = profesor.id;
        option.textContent = profesor.nombre;
        select.appendChild(option);
    });
}

function actualizarSelectMaterias() {
    const select = document.getElementById('horario-materia');
    while (select.options.length > 1) select.remove(1);
    materias.forEach(materia => {
        const option = document.createElement('option');
        option.value = materia.id;
        option.textContent = `${materia.nombre} (${materia.codigo})`;
        select.appendChild(option);
    });
}

function actualizarSelectVisualizacion() {
    const selectTipo = document.getElementById('visualizar-tipo');
    const selectElemento = document.getElementById('visualizar-elemento');
    selectElemento.innerHTML = '<option value="">Todos</option>';
    if (selectTipo.value === 'profesor') {
        profesores.forEach(profesor => {
            const option = document.createElement('option');
            option.value = profesor.id;
            option.textContent = profesor.nombre;
            selectElemento.appendChild(option);
        });
    } else {
        const cursosUnicos = [...new Set(horarios.map(h => h.curso))].sort((a, b) => {
            const getOrder = (curso) => {
                const base = curso.replace(/ (A|B|C)$/, '');
                const parallel = curso.match(/ (A|B|C)$/)?.[1] || '';
                const baseIndex = cursosDisponibles.indexOf(base);
                return baseIndex !== -1 ? baseIndex * 100 + (parallel.charCodeAt(0) || 0) : Infinity;
            };
            return getOrder(a) - getOrder(b);
        });
        cursosUnicos.forEach(curso => {
            const option = document.createElement('option');
            option.value = curso;
            option.textContent = curso;
            selectElemento.appendChild(option);
        });
    }
}

// Editar profesor
function editarProfesor(id) {
    const profesor = profesores.find(p => p.id === id);
    if (profesor) {
        profesorEditando = profesor;
        document.getElementById('profesor-nombre').value = profesor.nombre;
        document.getElementById('profesor-horas').value = profesor.horasSemanales;
        document.getElementById('profesor-campus').value = profesor.campus;
        document.getElementById('btn-registrar-profesor').textContent = 'Guardar Cambios';
    }
}

// Registrar profesor
function registrarProfesor() {
    const nombreInput = document.getElementById('profesor-nombre');
    const horasInput = document.getElementById('profesor-horas');
    const campusInput = document.getElementById('profesor-campus');
    const messageElement = document.getElementById('profesor-message');
    const nombre = nombreInput.value.trim();
    const horas = parseInt(horasInput.value);
    const campus = campusInput.value;

    if (!nombre || isNaN(horas) || !campus) {
        mostrarMensaje(messageElement, 'Por favor, complete todos los campos correctamente.', 'error');
        return;
    }
    if (horas < 1 || horas > 90) {
        mostrarMensaje(messageElement, 'Las horas deben estar entre 1 y 40.', 'error');
        return;
    }
    const nombreExistente = profesores.find(p => p.nombre.toLowerCase() === nombre.toLowerCase() && (!profesorEditando || p.id !== profesorEditando.id));
    if (nombreExistente) {
        mostrarMensaje(messageElement, 'El nombre del docente ya existe.', 'error');
        return;
    }
    try {
        if (profesorEditando) {
            profesorEditando.nombre = nombre;
            profesorEditando.horasSemanales = horas;
            profesorEditando.campus = campus;
            profesorEditando = null;
            document.getElementById('btn-registrar-profesor').textContent = 'Registrar Docente';
            mostrarMensaje(messageElement, 'Profesor actualizado exitosamente.', 'success');
        } else {
            const nuevoProfesor = { id: nextProfesorId++, nombre, horasSemanales: horas, campus, color: generarColorAleatorio() };
            profesores.push(nuevoProfesor);
            mostrarMensaje(messageElement, 'Profesor registrado exitosamente.', 'success');
        }
        actualizarTablaProfesores();
        actualizarSelects();
        nombreInput.value = '';
        horasInput.value = '';
        campusInput.value = '';
        nombreInput.focus();
        guardarDatos();
    } catch (error) {
        console.error('Error al registrar/actualizar profesor:', error);
        mostrarMensaje(messageElement, 'Ocurrió un error al procesar el profesor.', 'error');
    }
}

// Registrar materia
function registrarMateria() {
    const nombreInput = document.getElementById('materia-nombre');
    const codigoInput = document.getElementById('materia-codigo');
    const horasInput = document.getElementById('materia-horas');
    const messageElement = document.getElementById('materia-message');
    const nombre = nombreInput.value.trim();
    const codigo = codigoInput.value.trim().toUpperCase();
    const horas = parseInt(horasInput.value);

    if (!nombre || !codigo || isNaN(horas)) {
        mostrarMensaje(messageElement, 'Por favor, complete todos los campos correctamente.', 'error');
        return;
    }
    const codigoRegex = /^[A-Z]{3}\d{3}$/;
    if (!codigoRegex.test(codigo)) {
        mostrarMensaje(messageElement, 'El código debe tener el formato ABC123 (3 letras seguidas de 3 números).', 'error');
        return;
    }
    if (materias.some(m => m.codigo === codigo)) {
        mostrarMensaje(messageElement, 'Este código de materia ya está registrado.', 'error');
        return;
    }
    if (horas < 1 || horas > 30) {
        mostrarMensaje(messageElement, 'Las horas deben estar entre 1 y 30.', 'error');
        return;
    }
    try {
        const nuevaMateria = { id: nextMateriaId++, nombre, codigo, horas };
        materias.push(nuevaMateria);
        actualizarTablaMaterias();
        actualizarSelects();
        nombreInput.value = '';
        codigoInput.value = '';
        horasInput.value = '2';
        nombreInput.focus();
        mostrarMensaje(messageElement, 'Materia registrada exitosamente.', 'success');
        guardarDatos();
    } catch (error) {
        console.error('Error al registrar materia:', error);
        mostrarMensaje(messageElement, 'Ocurrió un error al registrar la materia.', 'error');
    }
}

// Eliminar profesor
function eliminarProfesor(id) {
    if (confirm('¿Está seguro de eliminar este docente y sus horarios asociados?')) {
        try {
            const horariosEliminados = horarios.filter(h => h.profesorId === id).length;
            horarios = horarios.filter(h => h.profesorId !== id);
            profesores = profesores.filter(p => p.id !== id);
            actualizarTablaProfesores();
            actualizarTablaHorarios();
            actualizarSelects();
            mostrarHorarioCompleto();
            guardarDatos();
            mostrarMensaje(document.getElementById('profesor-message'), `Docente y ${horariosEliminados} horarios eliminados.`, 'success');
        } catch (error) {
            console.error('Error al eliminar profesor:', error);
            mostrarMensaje(document.getElementById('profesor-message'), 'Error al eliminar el docente.', 'error');
        }
    }
}

// Eliminar materia
function eliminarMateria(id) {
    if (confirm('¿Está seguro de eliminar esta materia y sus horarios asociados?')) {
        try {
            const horariosEliminados = horarios.filter(h => h.materiaId === id).length;
            horarios = horarios.filter(h => h.materiaId !== id);
            materias = materias.filter(m => m.id !== id);
            actualizarTablaMaterias();
            actualizarTablaHorarios();
            actualizarSelects();
            mostrarHorarioCompleto();
            guardarDatos();
            mostrarMensaje(document.getElementById('materia-message'), `Materia y ${horariosEliminados} horarios eliminados.`, 'success');
        } catch (error) {
            console.error('Error al eliminar materia:', error);
            mostrarMensaje(document.getElementById('materia-message'), 'Error al eliminar la materia.', 'error');
        }
    }
}

// Eliminar horario individual
function eliminarHorario(id) {
    if (confirm('¿Está seguro de eliminar este horario?')) {
        try {
            horarios = horarios.filter(h => h.id !== id);
            actualizarTablaHorarios();
            mostrarHorarioCompleto();
            guardarDatos();
            mostrarMensaje(document.getElementById('horario-message'), 'Horario eliminado exitosamente.', 'success');
        } catch (error) {
            console.error('Error al eliminar horario:', error);
            mostrarMensaje(document.getElementById('horario-message'), 'Error al eliminar el horario.', 'error');
        }
    }
}

// Eliminar todos los horarios
function eliminarTodosHorarios() {
    if (confirm('¿Está seguro de eliminar TODOS los horarios asignados? Esta acción no se puede deshacer.')) {
        try {
            const cantidadEliminada = horarios.length;
            horarios = [];
            actualizarTablaHorarios();
            mostrarHorarioCompleto();
            guardarDatos();
            mostrarMensaje(document.getElementById('horario-message'), `${cantidadEliminada} horario(s) eliminados exitosamente.`, 'success');
        } catch (error) {
            console.error('Error al eliminar todos los horarios:', error);
            mostrarMensaje(document.getElementById('horario-message'), 'Error al eliminar los horarios.', 'error');
        }
    }
}

// Toggle table display
function toggleTableDisplay() {
    const tableContainer = document.getElementById('horario-table-container');
    const button = document.getElementById('btn-toggle-table');
    if (isTableCollapsed) {
        tableContainer.style.display = 'block';
        button.textContent = 'Colapsar Tabla';
    } else {
        tableContainer.style.display = 'none';
        button.textContent = 'Expandir Tabla';
    }
    isTableCollapsed = !isTableCollapsed;
}

// Desplegar horarios por curso
function desplegarHorariosPorCurso() {
    const container = document.getElementById('horarios-por-curso');
    container.innerHTML = '';

    const cursosUnicos = [...new Set(horarios.map(h => h.curso))].sort((a, b) => {
        const getOrder = (curso) => {
            const base = curso.replace(/ (A|B|C)$/, '');
            const parallel = curso.match(/ (A|B|C)$/)?.[1] || '';
            const baseIndex = cursosDisponibles.indexOf(base);
            return baseIndex !== -1 ? baseIndex * 100 + (parallel.charCodeAt(0) || 0) : Infinity;
        };
        return getOrder(a) - getOrder(b);
    });

    if (cursosUnicos.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #7f8c8d;">No hay horarios asignados a cursos.</p>';
        return;
    }

    cursosUnicos.forEach(curso => {
        const cursoHorarios = horarios.filter(h => h.curso === curso);
        if (cursoHorarios.length > 0) {
            const section = document.createElement('div');
            section.className = 'curso-section';

            const header = document.createElement('h4');
            header.className = 'curso-title';
            header.textContent = curso;
            header.style.cursor = 'pointer';
            header.addEventListener('click', () => {
                const details = section.querySelector('.curso-details');
                details.style.display = details.style.display === 'block' ? 'none' : 'block';
            });

            const details = document.createElement('div');
            details.className = 'curso-details';
            details.style.display = 'none';

            const table = document.createElement('table');
            table.className = 'horario-table';
            const thead = document.createElement('thead');
            const tbody = document.createElement('tbody');

            thead.innerHTML = '<tr><th>Docente</th><th>Materia</th><th>Día</th><th>Hora</th></tr>';
            table.appendChild(thead);

            cursoHorarios.forEach(h => {
                const profesor = profesores.find(p => p.id === h.profesorId);
                const materia = materias.find(m => m.id === h.materiaId);
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${profesor ? profesor.nombre : 'Receso'}</td>
                    <td>${materia ? materia.nombre : 'Receso'}</td>
                    <td>${h.dia}</td>
                    <td>${horasMap[h.hora]}</td>
                `;
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);
            details.appendChild(table);

            section.appendChild(header);
            section.appendChild(details);
            container.appendChild(section);
        }
    });
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    cargarDatosGuardados();
    actualizarTablaProfesores();
    actualizarTablaMaterias();
    actualizarTablaHorarios();
    actualizarSelects();
    mostrarHorarioCompleto(); // Llamada inicial para mostrar horarios al cargar

    document.getElementById('btn-registrar-profesor').addEventListener('click', registrarProfesor);
    document.getElementById('btn-registrar-materia').addEventListener('click', registrarMateria);
    document.getElementById('btn-asignar-horario').addEventListener('click', asignarHorarioManual);
    document.getElementById('btn-asignar-aleatorio').addEventListener('click', distribuirHorariosAutomaticamente);
    document.getElementById('btn-asignar-receso').addEventListener('click', asignarRecesoEGB);
    document.getElementById('btn-toggle-table').addEventListener('click', toggleTableDisplay);
    document.getElementById('btn-eliminar-todos-horarios').addEventListener('click', eliminarTodosHorarios);

    document.getElementById('filtro-anio').addEventListener('change', actualizarTablaHorarios);
    document.getElementById('filtro-campus').addEventListener('change', actualizarTablaHorarios);

    document.getElementById('visualizar-tipo').addEventListener('change', () => {
        actualizarSelectVisualizacion();
        mostrarHorarioCompleto();
    });
    document.getElementById('visualizar-elemento').addEventListener('change', mostrarHorarioCompleto);

    document.getElementById('btn-exportar-pdf').addEventListener('click', exportarPDF);
    document.getElementById('btn-exportar-excel').addEventListener('click', exportarExcel);
    document.getElementById('btn-exportar-word').addEventListener('click', exportarWord);
    document.getElementById('btn-desplegar-horarios').addEventListener('click', desplegarHorariosPorCurso); // Añadido para el botón

    const cursoSelect = document.getElementById('horario-curso');
    const paraleloLabel = document.getElementById('paralelo-label');
    const paraleloSelect = document.getElementById('horario-paralelo');
    cursoSelect.addEventListener('change', () => {
        const curso = cursoSelect.value;
        if (curso.includes('Inicial') || curso.includes('BGU')) {
            paraleloLabel.style.display = 'none';
            paraleloSelect.style.display = 'none';
            paraleloSelect.required = false;
        } else {
            paraleloLabel.style.display = 'block';
            paraleloSelect.style.display = 'block';
            paraleloSelect.required = true;
        }
    });
    if (cursoSelect.value && (cursoSelect.value.includes('Inicial') || cursoSelect.value.includes('BGU'))) {
        paraleloLabel.style.display = 'none';
        paraleloSelect.style.display = 'none';
        paraleloSelect.required = false;
    }

    const todaSemanaCheckbox = document.getElementById('seleccion-toda-semana');
    const porDiaCheckbox = document.getElementById('seleccion-por-dia');
    const diaOptions = document.getElementById('dia-options');
    const diaSelectElement = document.getElementById('horario-dia');
    function updateDaySelection() {
        if (todaSemanaCheckbox.checked && porDiaCheckbox.checked) porDiaCheckbox.checked = false;
        if (todaSemanaCheckbox.checked) {
            diaOptions.style.display = 'none';
            diaSelectElement.required = false;
        } else if (porDiaCheckbox.checked) {
            diaOptions.style.display = 'block';
            diaSelectElement.required = true;
        } else {
            diaOptions.style.display = 'none';
            diaSelectElement.required = false;
        }
    }
    todaSemanaCheckbox.addEventListener('change', updateDaySelection);
    porDiaCheckbox.addEventListener('change', updateDaySelection);
    if (!todaSemanaCheckbox.checked && !porDiaCheckbox.checked) todaSemanaCheckbox.checked = true;
    updateDaySelection();
});

// Función asignarHorarioManual
function asignarHorarioManual() {
    const profesorSelect = document.getElementById('horario-profesor');
    const materiaSelect = document.getElementById('horario-materia');
    const cursoSelect = document.getElementById('horario-curso');
    const paraleloSelect = document.getElementById('horario-paralelo');
    const todaSemanaCheckbox = document.getElementById('seleccion-toda-semana');
    const porDiaCheckbox = document.getElementById('seleccion-por-dia');
    const diaSelect = document.getElementById('horario-dia');
    const horaSelect = document.getElementById('horario-hora');
    const messageElement = document.getElementById('horario-message');

    const profesorId = parseInt(profesorSelect.value);
    const materiaId = parseInt(materiaSelect.value);
    const cursoBase = cursoSelect.value;
    const paralelo = paraleloSelect.value || '';
    const horasSeleccionadas = Array.from(horaSelect.selectedOptions).map(option => parseInt(option.value));

    if (!profesorId || !materiaId || !cursoBase || horasSeleccionadas.length === 0 || 
        (!todaSemanaCheckbox.checked && !porDiaCheckbox.checked) || 
        (porDiaCheckbox.checked && !diaSelect.value)) {
        mostrarMensaje(messageElement, 'Por favor, complete todos los campos.', 'error');
        return;
    }

    const profesor = profesores.find(p => p.id === profesorId);
    const materia = materias.find(m => m.id === materiaId);
    let curso = cursoBase;

    if (!cursoBase.includes('Inicial') && !cursoBase.includes('BGU') && paralelo) {
        curso = `${cursoBase} ${paralelo}`;
    }

    const horasAsignadasProfesor = horarios.filter(h => h.profesorId === profesorId).length;
    const dias = todaSemanaCheckbox.checked ? ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'] : [diaSelect.value];
    const totalHorasNuevas = dias.length * horasSeleccionadas.length;

    if (horasAsignadasProfesor + totalHorasNuevas > profesor.horasSemanales) {
        mostrarMensaje(messageElement, `El número de horas excede las ${profesor.horasSemanales} horas semanales del docente. Horas asignadas: ${horasAsignadasProfesor}, Nuevas: ${totalHorasNuevas}`, 'error');
        return;
    }

    let hayConflictos = false;
    for (const diaActual of dias) {
        for (const hora of horasSeleccionadas) {
            const conflictos = detectarConflictos(profesorId, curso, diaActual, hora);
            if (conflictos.length > 0) {
                hayConflictos = true;
                mostrarMensaje(messageElement, `Conflicto detectado: ${conflictos.join(' ')}`, 'error');
                return;
            }
        }
    }

    try {
        let asignacionesRealizadas = 0;
        for (const diaActual of dias) {
            for (const hora of horasSeleccionadas) {
                const nuevoHorario = {
                    id: nextHorarioId++,
                    profesorId: profesorId,
                    materiaId: materiaId,
                    curso: curso,
                    dia: diaActual,
                    hora: hora,
                    campus: profesor.campus
                };
                horarios.push(nuevoHorario);
                asignacionesRealizadas++;
            }
        }
        actualizarTablaHorarios();
        mostrarHorarioCompleto();
        mostrarMensaje(messageElement, `${asignacionesRealizadas} horario(s) asignado(s) exitosamente.`, 'success');
        guardarDatos();
    } catch (error) {
        console.error('Error al asignar horario:', error);
        mostrarMensaje(messageElement, 'Ocurrió un error al asignar el horario.', 'error');
    }
}

// Función detectarConflictos
function detectarConflictos(profesorId, curso, dia, hora) {
    return horarios.filter(h => 
        (h.profesorId === profesorId || h.curso === curso) && 
        h.dia === dia && 
        h.hora === hora
    );
}