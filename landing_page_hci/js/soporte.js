document.addEventListener('DOMContentLoaded', () => {
    const lista = document.getElementById('lista-incidencias');
    if (!lista || !window.CM) return;
    if (!window.CMRol || !window.CMRol.tienePermiso('soporte_tecnico')) return;

    const storageKey = 'cm_tickets_v1';
    const esc = CM.esc;
    const tiposTecnicos = ['Uso de la plataforma', 'Fichas técnicas y reportes ESG'];
    const estados = {
        abierto: 'Abierto',
        en_proceso: 'En atención',
        escalado: 'Escalado a Administración',
        resuelto: 'Resuelto'
    };
    const leerTickets = () => {
        const raw = localStorage.getItem(storageKey);
        const value = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(value)) throw new Error('El almacenamiento de incidencias no contiene una lista válida.');
        return value;
    };
    const mostrarAlerta = (texto) => {
        const alerta = document.getElementById('soporte-alerta');
        alerta.textContent = texto;
        alerta.classList.add('visible');
        window.setTimeout(() => alerta.classList.remove('visible'), 3500);
    };
    const render = () => {
        let tickets;
        try {
            tickets = leerTickets().filter((ticket) => tiposTecnicos.includes(ticket.categoria));
        } catch (error) {
            document.getElementById('soporte-resumen').textContent = 'No se pudo cargar la bandeja de incidencias.';
            mostrarAlerta('Error al leer las incidencias técnicas. Contacta a Administración.');
            return;
        }
        document.getElementById('soporte-resumen').textContent =
            `${tickets.length} incidencia${tickets.length === 1 ? '' : 's'} técnica${tickets.length === 1 ? '' : 's'} registrada${tickets.length === 1 ? '' : 's'}.`;
        if (!tickets.length) {
            lista.innerHTML = '<li class="empty-state"><p>No hay incidencias técnicas registradas.</p><p>Los usuarios pueden reportar errores desde Ayuda.</p></li>';
            return;
        }
        lista.innerHTML = tickets.map((ticket) => `
            <li class="ticket-card">
                <div class="ticket-head">
                    <div><h3>${esc(ticket.id)} — ${esc(ticket.asunto)}</h3>
                    <p class="text-sm">${esc(ticket.categoria)} · Reportado por ${esc(ticket.usuario && ticket.usuario.empresa || 'Usuario')}</p></div>
                    <span class="tag-status ${ticket.estado === 'resuelto' ? 'success' : 'warning'}">${esc(estados[ticket.estado] || estados.abierto)}</span>
                </div>
                <p>${esc(ticket.descripcion)}</p>
                <form data-responder="${esc(ticket.id)}" class="support-response">
                    <label for="estado-${esc(ticket.id)}">Estado de atención</label>
                    <select id="estado-${esc(ticket.id)}" name="estado">
                        <option value="abierto" ${ticket.estado === 'abierto' ? 'selected' : ''}>Abierto</option>
                        <option value="en_proceso" ${ticket.estado === 'en_proceso' ? 'selected' : ''}>En atención</option>
                        <option value="escalado" ${ticket.estado === 'escalado' ? 'selected' : ''}>Escalado a Administración</option>
                        <option value="resuelto" ${ticket.estado === 'resuelto' ? 'selected' : ''}>Resuelto</option>
                    </select>
                    <label for="respuesta-${esc(ticket.id)}">Diagnóstico o asistencia técnica</label>
                    <textarea id="respuesta-${esc(ticket.id)}" name="respuesta" rows="2" required placeholder="Describe la solución aplicada o los pasos para resolver el problema."></textarea>
                    <button class="btn-secondary" type="submit">Guardar respuesta técnica</button>
                </form>
            </li>
        `).join('');
    };

    lista.addEventListener('submit', (event) => {
        const form = event.target.closest('form[data-responder]');
        if (!form) return;
        event.preventDefault();
        const respuesta = form.elements.respuesta.value.trim();
        const estado = form.elements.estado.value;
        if (!respuesta) {
            form.elements.respuesta.focus();
            return;
        }
        let tickets;
        try {
            tickets = leerTickets();
        } catch (error) {
            mostrarAlerta('No se pudieron cargar los datos de la incidencia. Actualiza la página e inténtalo nuevamente.');
            return;
        }
        const ticket = tickets.find((item) => item.id === form.dataset.responder);
        if (!ticket) {
            mostrarAlerta('No se encontró la incidencia. Actualiza la página e inténtalo nuevamente.');
            return;
        }
        ticket.historial = Array.isArray(ticket.historial) ? ticket.historial : [];
        ticket.historial.push({
            fecha: new Date().toLocaleString('es-PE'),
            autor: 'Equipo de Soporte Técnico',
            rol: 'Soporte',
            mensaje: respuesta
        });
        ticket.cambiosEstado = Array.isArray(ticket.cambiosEstado) ? ticket.cambiosEstado : [];
        if (ticket.estado !== estado) {
            ticket.cambiosEstado.push({
                fecha: new Date().toLocaleString('es-PE'),
                de: ticket.estado,
                a: estado,
                por: 'Equipo de Soporte Técnico'
            });
        }
        ticket.estado = estado;
        if (estado === 'resuelto') {
            ticket.solucionFinal = respuesta;
            ticket.resueltoTs = Date.now();
        }
        try {
            localStorage.setItem(storageKey, JSON.stringify(tickets));
        } catch (error) {
            mostrarAlerta('No se pudo guardar la respuesta técnica en este navegador.');
            return;
        }
        mostrarAlerta(`Respuesta guardada para ${ticket.id}.`);
        render();
    });
    render();
});
