// Assign schedule manually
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
    const paralelo = paraleloSelect.value;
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

    if (!cursoBase.includes('BGU') && !cursoBase.includes('Inicial')) {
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

// Detect conflicts
function detectarConflictos(profesorId, curso, dia, hora) {
    const conflictos = [];
    const conflictoProfesor = horarios.find(h => h.profesorId === profesorId && h.dia === dia && h.hora === hora);
    if (conflictoProfesor) {
        const materia = materias.find(m => m.id === conflictoProfesor.materiaId);
        conflictos.push(`El docente ya tiene ${materia ? materia.nombre : 'una materia'} a esta hora en el curso ${conflictoProfesor.curso}.`);
    }
    const horasDiaProfesor = horarios.filter(h => h.profesorId === profesorId && h.dia === dia).length;
    if (horasDiaProfesor >= 2) {
        conflictos.push(`El docente ya tiene el máximo de 2 horas asignadas para este día.`);
    }
    return conflictos;
}

// Automatic schedule distribution
function distribuirHorariosAutomaticamente() {
    const profesorSelect = document.getElementById('horario-profesor');
    const materiaSelect = document.getElementById('horario-materia');
    const cursoSelect = document.getElementById('horario-curso');
    const paraleloSelect = document.getElementById('horario-paralelo');
    const todaSemanaCheckbox = document.getElementById('seleccion-toda-semana');
    const porDiaCheckbox = document.getElementById('seleccion-por-dia');
    const diaSelect = document.getElementById('horario-dia');
    const messageElement = document.getElementById('horario-message');

    const profesorId = parseInt(profesorSelect.value);
    const materiaId = parseInt(materiaSelect.value);
    const cursoBase = cursoSelect.value;
    const paralelo = paraleloSelect.value;

    if (!profesorId || !materiaId || !cursoBase || 
        (!todaSemanaCheckbox.checked && !porDiaCheckbox.checked) || 
        (porDiaCheckbox.checked && !diaSelect.value)) {
        mostrarMensaje(messageElement, 'Seleccione un docente, materia, curso y día para la asignación automática.', 'error');
        return;
    }

    const profesor = profesores.find(p => p.id === profesorId);
    const materia = materias.find(m => m.id === materiaId);
    let curso = cursoBase;

    if (!cursoBase.includes('BGU') && !cursoBase.includes('Inicial')) {
        curso = `${cursoBase} ${paralelo}`;
    }

    if (confirm(`¿Desea distribuir automáticamente las horas para el curso ${curso} en ${todaSemanaCheckbox.checked ? 'todos los días' : diaSelect.value} usando solo el docente ${profesor.nombre} y la materia ${materia.nombre}?`)) {
        try {
            const dias = todaSemanaCheckbox.checked ? ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'] : [diaSelect.value];
            const horasDia = Object.keys(horasMap).map(Number).sort((a, b) => a - b);
            let asignacionesRealizadas = 0;

            // Calcular horas ya asignadas de esta materia por este docente
            const horasAsignadasMateriaDocente = horarios.filter(h => h.profesorId === profesorId && h.materiaId === materiaId).length;
            const horasDisponiblesMateria = materia.horas - horasAsignadasMateriaDocente;
            const horasRestantesProfesor = profesor.horasSemanales - horarios.filter(h => h.profesorId === profesorId).length;

            if (horasDisponiblesMateria <= 0) {
                mostrarMensaje(messageElement, 'La materia ya ha alcanzado su límite de horas asignadas.', 'error');
                return;
            }
            if (horasRestantesProfesor <= 0) {
                mostrarMensaje(messageElement, 'No hay horas restantes para este docente.', 'error');
                return;
            }

            const horasMaximas = Math.min(horasDisponiblesMateria, horasRestantesProfesor);
            let maxIntentos = 500;

            while (asignacionesRealizadas < horasMaximas && maxIntentos > 0) {
                maxIntentos--;
                const diaActual = dias[Math.random() * dias.length | 0];
                const horasOcupadas = horarios.filter(h => h.dia === diaActual).map(h => h.hora);
                const horasDisponibles = horasDia.filter(hora => !horasOcupadas.includes(hora));

                if (horasDisponibles.length === 0) continue;

                const hora = horasDisponibles[Math.random() * horasDisponibles.length | 0];
                const conflictos = horarios.filter(h => 
                    (h.profesorId === profesorId || (h.curso === curso && h.materiaId === materiaId)) && 
                    h.dia === diaActual && h.hora === hora
                );

                if (conflictos.length > 0) continue;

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
            actualizarTablaHorarios();
            mostrarHorarioCompleto();
            guardarDatos();
            if (asignacionesRealizadas > 0) {
                mostrarMensaje(messageElement, `Se asignaron ${asignacionesRealizadas} horas automáticamente para ${curso} en ${todaSemanaCheckbox.checked ? 'todos los días' : diaSelect.value}.`, 'success');
            } else {
                mostrarMensaje(messageElement, 'No se pudieron asignar horas automáticamente debido a conflictos o falta de disponibilidad.', 'error');
            }
        } catch (error) {
            console.error('Error al distribuir horarios:', error);
            mostrarMensaje(messageElement, 'Ocurrió un error al distribuir los horarios.', 'error');
        }
    }
}

function horasDiaProfesor(dia, profesorId) {
    return horarios.filter(h => h.profesorId === profesorId && h.dia === dia).length;
}

// Assign break to all EGB courses
function asignarRecesoEGB() {
    const diaSelect = document.getElementById('horario-dia');
    const horaSelect = document.getElementById('horario-hora');
    const messageElement = document.getElementById('horario-message');
    const dia = diaSelect.value;
    const horasSeleccionadas = Array.from(horaSelect.selectedOptions).map(option => parseInt(option.value));

    if (!dia || horasSeleccionadas.length === 0) {
        mostrarMensaje(messageElement, 'Por favor, seleccione un día y una hora para el receso.', 'error');
        return;
    }
    if (confirm(`¿Desea asignar el receso a todos los cursos EGB (1ro a 10mo) en ${dia} a las ${horasSeleccionadas.map(h => horasMap[h]).join(', ')}?`)) {
        try {
            let asignacionesRealizadas = 0;
            const cursosEGB = cursosDisponibles.filter(c => c.includes('EGB') && !c.includes('BGU'));
            const paralelos = ['A', 'B', 'C'];
            cursosEGB.forEach(cursoBase => {
                paralelos.forEach(paralelo => {
                    const curso = `${cursoBase} ${paralelo}`;
                    horasSeleccionadas.forEach(hora => {
                        const conflicto = horarios.find(h => h.curso === curso && h.dia === dia && h.hora === hora);
                        if (!conflicto) {
                            const nuevoHorario = {
                                id: nextHorarioId++,
                                profesorId: null,
                                materiaId: null,
                                curso: curso,
                                dia: dia,
                                hora: hora,
                                campus: 1
                            };
                            horarios.push(nuevoHorario);
                            asignacionesRealizadas++;
                        }
                    });
                });
            });
            actualizarTablaHorarios();
            mostrarHorarioCompleto();
            guardarDatos();
            mostrarMensaje(messageElement, `Se asignaron ${asignacionesRealizadas} recesos exitosamente.`, 'success');
        } catch (error) {
            console.error('Error al asignar receso:', error);
            mostrarMensaje(messageElement, 'Ocurrió un error al asignar el receso.', 'error');
        }
    }
}