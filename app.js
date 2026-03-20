// Archivo app.js

const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw6-5W-dHLWIFX2vvKCBMccbvjI75kvfMuvpKZ2r8z2QCpS6JqmqeHMGrrKHUMOi9xV/exec';

// Proteger la ruta principal
const userName = localStorage.getItem('bank_broke_user');
if (!userName) {
    window.location.href = 'login.html';
}

document.addEventListener('DOMContentLoaded', () => {
    
    // Personalizar el nombre
    const userNameDisplay = document.querySelector('.accent-text');
    if(userNameDisplay && userName) {
        userNameDisplay.textContent = userName.charAt(0).toUpperCase() + userName.slice(1);
    }

    // Comprobación de ROL ADMINISTRADOR
    if(userName && userName.toLowerCase() === 'admin') {
        const navAdmin = document.getElementById('nav-admin');
        if(navAdmin) navAdmin.style.display = 'block'; // Liberar panel top secret
    }

    // Nav Routing y Sidebar
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('sidebar-toggle');
    if(toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            sidebar.classList.toggle('close');
        });
    }

    const navLinks = document.querySelectorAll('.nav-links li');
    const appViews = document.querySelectorAll('.app-view');

    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault(); 
            if(this.classList.contains('logout-btn')) return;

            const targetId = this.getAttribute('data-target');
            if(!targetId) return;

            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');

            appViews.forEach(view => {
                view.style.display = 'none';
            });
            
            const targetView = document.getElementById(targetId);
            if(targetView) {
                targetView.style.display = 'block';
            }
        });
    });

    // 2. Lógica del Modal Transaccion
    const modalOverlay = document.getElementById('tx-modal');
    const btnCancel = document.getElementById('btn-cancelar');
    const btnSave = document.getElementById('btn-guardar');
    // Prevenimos que el de aportes dispare este código
    const btnAddActions = document.querySelectorAll('.action-btn:not(#btn-open-aporte-modal)');

    btnAddActions.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const btnElement = e.currentTarget;
            const type = btnElement.getAttribute('data-type');
            const tipoGroup = document.getElementById('tx-tipo').parentElement;
            const tipoSelect = document.getElementById('tx-tipo');
            const modalTitle = document.querySelector('#tx-modal h3');
            
            if (modalTitle) {
                const titles = { 'gasto': 'Nuevo Gasto', 'ingreso': 'Nuevo Ingreso', 'transaccion': 'Nueva Transacción' };
                modalTitle.textContent = titles[type] || 'Nueva Transacción';
            }
            
            if(type === 'gasto' || type === 'ingreso') {
                tipoSelect.value = type;
                if(tipoGroup) tipoGroup.style.display = 'none'; 
            } else {
                if(tipoGroup) tipoGroup.style.display = 'flex'; 
            }
            
            if(modalOverlay) modalOverlay.classList.add('active');
        });
    });

    if(btnCancel) {
        btnCancel.addEventListener('click', () => {
            modalOverlay.classList.remove('active');
            document.getElementById('tx-concepto').value = '';
            document.getElementById('tx-monto').value = '';
            document.getElementById('tx-tipo').value = 'gasto';
        });
    }

    if(btnSave) {
        btnSave.addEventListener('click', async () => {
            const concepto = document.getElementById('tx-concepto').value;
            const monto = parseFloat(document.getElementById('tx-monto').value);
            const tipo = document.getElementById('tx-tipo').value;
            const comboTarjeta = document.getElementById('tx-tarjeta');
            const tarjeta = comboTarjeta ? comboTarjeta.value : 'Efectivo';

            if(!concepto || !monto) return alert("Por favor, rellena todos los datos");

            modalOverlay.classList.remove('active');
            const listContainer = document.querySelector('.transaction-list');
            listContainer.innerHTML = `<div class="empty-state"><i class='bx bx-loader-alt bx-spin'></i><p>Enviando...</p></div>`;

            try {
                await fetch(SCRIPT_URL, {
                    method: 'POST',
                    body: JSON.stringify({
                        action: 'transaction',
                        usuario: userName,
                        concepto,
                        monto,
                        tipo,
                        tarjeta
                    })
                });
                document.getElementById('tx-concepto').value = '';
                document.getElementById('tx-monto').value = '';
                fetchData();
            } catch(e) {
                console.error("Error al enviar", e);
                alert("Error al guardar la transacción. Revisa la consola.");
                fetchData();
            }
        });
    }

    // 3. Lógica Modal Mis Cuentas / Tarjetas
    const cardModalOverlay = document.getElementById('card-modal');
    const btnOpenCard = document.getElementById('btn-open-card-modal');
    const btnCancelCard = document.getElementById('btn-cancelar-card');
    const btnSaveCard = document.getElementById('btn-guardar-card');

    if(btnOpenCard) {
        btnOpenCard.addEventListener('click', () => {
            cardModalOverlay.classList.add('active');
        });
    }

    if(btnCancelCard) {
        btnCancelCard.addEventListener('click', () => {
            cardModalOverlay.classList.remove('active');
            document.getElementById('card-name').value = '';
        });
    }

    if(btnSaveCard) {
        btnSaveCard.addEventListener('click', async () => {
            const cardName = document.getElementById('card-name').value.trim();
            if(!cardName) return alert('Por favor, ingresa un nombre para tu tarjeta');

            cardModalOverlay.classList.remove('active');
            
            const cardsContainer = document.getElementById('cards-container');
            const originalHTML = cardsContainer.innerHTML;
            cardsContainer.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><i class='bx bx-loader-alt bx-spin'></i><p>Guardando Tarjeta...</p></div>`;

            try {
                const response = await fetch(SCRIPT_URL, {
                    method: 'POST',
                    body: JSON.stringify({
                        action: 'add_card',
                        usuario: userName,
                        nombreTarjeta: cardName
                    })
                });
                const result = await response.json();

                if(result.status === 'success') {
                    document.getElementById('card-name').value = '';
                    fetchData(); // Refrescar 
                } else {
                    alert(result.message || 'Error guardando.');
                    cardsContainer.innerHTML = originalHTML; // revert
                }
            } catch(e) {
                console.error(e);
                alert('No se pudo conectar a Google Sheets.');
                cardsContainer.innerHTML = originalHTML;
            }
        });
    }

    // 4. Lógica Modal Usuarios (Admin Only)
    const adminUserModal = document.getElementById('admin-user-modal');
    const btnOpenAdmin = document.getElementById('btn-open-user-modal');
    const btnCancelAdmin = document.getElementById('btn-cancelar-user');
    const btnSaveAdmin = document.getElementById('btn-guardar-user');

    if(btnOpenAdmin) {
        btnOpenAdmin.addEventListener('click', () => adminUserModal.classList.add('active'));
    }
    if(btnCancelAdmin) {
        btnCancelAdmin.addEventListener('click', () => {
            adminUserModal.classList.remove('active');
            document.getElementById('admin-new-user').value = '';
            document.getElementById('admin-new-pin').value = '';
        });
    }
    if(btnSaveAdmin) {
        btnSaveAdmin.addEventListener('click', async () => {
            const u = document.getElementById('admin-new-user').value.trim().toLowerCase();
            const p = document.getElementById('admin-new-pin').value.trim();
            if(!u || !p) return alert('Completa todos los campos para el nuevo usuario.');

            adminUserModal.classList.remove('active');
            document.getElementById('users-container').innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><i class='bx bx-loader-alt bx-spin'></i><p>Inscribiendo Usuario...</p></div>`;

            try {
                const response = await fetch(SCRIPT_URL, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'register', usuario: u, pin: p })
                });
                const res = await response.json();
                if(res.status === 'success') {
                    document.getElementById('admin-new-user').value = '';
                    document.getElementById('admin-new-pin').value = '';
                    alert('Usuario Registrado en la Base de Datos.');
                    fetchData();
                } else {
                    alert('Aviso del Servidor: ' + res.message);
                    fetchData();
                }
            } catch(e) {
                alert('No se pudo conectar.');
                fetchData();
            }
        });
    }

    // 5. Lógica Modal Metas de Ahorro
    const goalModalOverlay = document.getElementById('goal-modal');
    const btnOpenGoal = document.getElementById('btn-open-goal-modal');
    const btnCancelGoal = document.getElementById('btn-cancelar-goal');
    const btnSaveGoal = document.getElementById('btn-guardar-goal');
    
    const goalNameInp = document.getElementById('goal-name');
    const goalAmountInp = document.getElementById('goal-amount');
    const goalMonthsInp = document.getElementById('goal-months');
    const estimationLabel = document.getElementById('goal-estimation');
    
    const recalcGoal = () => {
        if(!goalAmountInp || !goalMonthsInp || !estimationLabel) return;
        let amt = parseFloat(goalAmountInp.value) || 0;
        let mos = parseInt(goalMonthsInp.value) || 0;
        let checks = document.querySelectorAll('#goal-participants input[type="checkbox"]:checked');
        let count = checks.length;
        
        if (amt > 0 && mos > 0 && count > 0) {
            let p = (amt / mos) / count;
            estimationLabel.innerHTML = `<i class='bx bx-line-chart'></i> Cuota de sacrificio ideal: <strong>$${p.toFixed(2)}</strong> al mes p/persona`;
            estimationLabel.style.color = 'var(--success)';
        } else {
            estimationLabel.innerHTML = `<i class='bx bx-info-circle'></i> Rellena el monto, los plazos y escoge al equipo para calcular.`;
            estimationLabel.style.color = 'var(--text-tertiary)';
        }
    };
    
    if(goalAmountInp) goalAmountInp.addEventListener('input', recalcGoal);
    if(goalMonthsInp) goalMonthsInp.addEventListener('input', recalcGoal);
    document.getElementById('goal-participants')?.addEventListener('change', recalcGoal);

    if(btnOpenGoal) {
        btnOpenGoal.addEventListener('click', () => {
            goalModalOverlay.classList.add('active');
            recalcGoal();
        });
    }

    if(btnCancelGoal) {
        btnCancelGoal.addEventListener('click', () => {
            if(goalModalOverlay) goalModalOverlay.classList.remove('active');
            if(goalNameInp) goalNameInp.value = '';
            if(goalAmountInp) goalAmountInp.value = '';
            if(goalMonthsInp) goalMonthsInp.value = '';
            if(estimationLabel) estimationLabel.innerHTML = '';
        });
    }

    if(btnSaveGoal) {
        btnSaveGoal.addEventListener('click', async () => {
            const name = goalNameInp.value.trim();
            const amt = parseFloat(goalAmountInp.value);
            const mos = parseInt(goalMonthsInp.value);
            
            let checks = document.querySelectorAll('#goal-participants input[type="checkbox"]:checked');
            let parts = Array.from(checks).map(cb => cb.value);
            
            // Reasegurar el creador (en caso lo desmarquen)
            if (!parts.includes(userName.toLowerCase())) {
                parts.push(userName.toLowerCase());
            }

            if(!name || !amt || !mos) return alert('Completa título, monto y límite temporal de tu Meta de Ahorro.');
            if(parts.length === 0) return alert('Debes incluir participantes al grupo de ahorro.');

            let finalP = (amt / mos) / parts.length;

            goalModalOverlay.classList.remove('active');
            const container = document.getElementById('metas-container');
            const originalHTML = container.innerHTML;
            container.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><i class='bx bx-loader-alt bx-spin'></i><p>Lanzando meta conjunta...</p></div>`;

            try {
                const response = await fetch(SCRIPT_URL, {
                    method: 'POST',
                    body: JSON.stringify({
                        action: 'create_goal',
                        creador: userName,
                        nombreMeta: name,
                        monto: amt,
                        meses: mos,
                        participantes: parts.join(', '),
                        cuota: finalP
                    })
                });
                const result = await response.json();
                if(result.status === 'success') {
                    btnCancelGoal.click(); // limpiar form
                    setTimeout(fetchData, 500); // recargar data local
                } else {
                    alert('Error del Servidor: ' + result.message);
                    container.innerHTML = originalHTML;
                }
            } catch(e) {
                alert('No se ha podido concretar la operación.');
                container.innerHTML = originalHTML;
            }
        });
    }

    // 6. Lógica Modal Aportes a Metas (Dashboard)
    const aporteModalOverlay = document.getElementById('aporte-modal');
    const btnOpenAporte = document.getElementById('btn-open-aporte-modal');
    const btnCancelAporte = document.getElementById('btn-cancelar-aporte');
    const btnSaveAporte = document.getElementById('btn-guardar-aporte');

    if(btnOpenAporte) {
        btnOpenAporte.addEventListener('click', () => {
            if(aporteModalOverlay) aporteModalOverlay.classList.add('active');
        });
    }

    if(btnCancelAporte) {
        btnCancelAporte.addEventListener('click', () => {
            if(aporteModalOverlay) aporteModalOverlay.classList.remove('active');
            document.getElementById('aporte-monto').value = '';
        });
    }

    if(btnSaveAporte) {
        btnSaveAporte.addEventListener('click', async () => {
            const metaObj = document.getElementById('aporte-meta-combo').value;
            const amt = parseFloat(document.getElementById('aporte-monto').value);
            const tarj = document.getElementById('aporte-tarjeta').value;

            if(!metaObj || !amt) return alert('Debes seleccionar una meta e ingresar un monto válido.');

            aporteModalOverlay.classList.remove('active');
            const listContainer = document.querySelector('.transaction-list');
            listContainer.innerHTML = `<div class="empty-state"><i class='bx bx-loader-alt bx-spin'></i><p>Transfiriendo fondos a la meta...</p></div>`;

            try {
                 // Hack: Usamos 'transaction', pero de tipo 'aporte_meta'. El concepto será el Nombre para amarrarlo.
                await fetch(SCRIPT_URL, {
                    method: 'POST',
                    body: JSON.stringify({
                        action: 'transaction',
                        usuario: userName,
                        concepto: metaObj,
                        monto: amt,
                        tipo: 'aporte_meta',
                        tarjeta: tarj
                    })
                });
                document.getElementById('aporte-monto').value = '';
                fetchData();
            } catch(e) {
                alert('No se enviaron los fondos.');
                fetchData();
            }
        });
    }

    // Final Setup -> Cargar Todo
    fetchData();
});

// Función Global de Eliminar llamada desde el render html
window.deleteUser = async function(userEliminar) {
    if(!confirm(`⚠️ PELIGRO: ¿Estás seguro de ELIMINAR el acceso permanente del usuario '${userEliminar}'?`)) return;
    document.getElementById('users-container').innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><i class='bx bx-loader-alt bx-spin'></i><p>Purgando credenciales...</p></div>`;
    
    try {
        const response = await fetch(SCRIPT_URL, {
            method: 'POST',
            body: JSON.stringify({ action: 'delete_user', usuario_a_eliminar: userEliminar })
        });
        const res = await response.json();
        if(res.status === 'success') { fetchData(); } else {
            alert('Fallo al purgar: ' + res.message); fetchData();
        }
    } catch(e) {
        alert('Error conectando con la deidad base.'); fetchData();
    }
}

async function fetchData() {
    const listContainer = document.querySelector('.transaction-list');
    
    if(listContainer) {
        listContainer.innerHTML = `
            <div class="empty-state">
                <i class='bx bx-loader-alt bx-spin'></i>
                <p>Sincronizando con Google Sheets...</p>
            </div>
        `;
    }

    try {
        const response = await fetch(SCRIPT_URL);
        const result = await response.json();
        
        if (Array.isArray(result)) {
            renderData(result);
            renderCards([]);
        } else {
            renderData(result.transacciones || []);
            renderCards(result.tarjetas || []);
            renderAdminUsers(result.usuarios || []);
            renderUsersForGoalModal(result.usuarios || []);
            renderMetas(result.metas || []);
            renderDashboardGoals(result.metas || [], result.transacciones || []);
        }
    } catch (error) {
        console.error("Error cargando datos:", error);
        if(listContainer) {
            listContainer.innerHTML = `
                <div class="empty-state">
                    <i class='bx bx-error-circle' style="color:var(--danger)"></i>
                    <p>Error de conexión al obtener datos.</p>
                </div>
            `;
        }
    }
}

function renderUsersForGoalModal(usuarios) {
    const list = document.getElementById('goal-participants');
    if(!list) return;
    if(usuarios.length === 0) { list.innerHTML = `<p style="font-size:0.85rem;">Ningún usuario para incluir.</p>`; return; }
    
    let html = '';
    // Formar checkboxes únicos dinámicos.
    usuarios.forEach(u => {
        let vals = Object.values(u);
        let n = u.Usuario || u.usuario || vals[1];
        let sn = String(n).toLowerCase();
        
        let labelColor = sn === userName.toLowerCase() ? 'color: var(--primary); font-weight:600;' : 'color: var(--text-primary)';
        let checkedFlag = sn === userName.toLowerCase() ? 'checked onclick="return false;"' : ''; 
        // Force the creator into the checkbox dynamically so they cannot exit it
        
        html += `
            <label style="display:flex; align-items:center; gap:0.5rem; ${labelColor}; margin-bottom:0.5rem; cursor:pointer; background:rgba(255,255,255,0.02); padding:0.5rem; border-radius:0.4rem; border:1px solid rgba(255,255,255,0.05);">
                <input type="checkbox" value="${sn}" ${checkedFlag} />
                <span style="text-transform:capitalize; font-size:0.95rem;">${sn}</span>
            </label>
        `;
    });
    list.innerHTML = html;
}

function renderDashboardGoals(metas, transacciones) {
    const container = document.getElementById('dashboard-goals-container');
    const comboMeta = document.getElementById('aporte-meta-combo');
    if(!container) return;

    // Solo enseñamos progreso de metas en las que el usuario actual exista
    const myMetas = metas.filter(m => {
        let vals = Object.values(m);
        let parts = m.Participantes || vals[5] || '';
        return String(parts).toLowerCase().includes(userName.toLowerCase());
    });

    if(comboMeta) {
        comboMeta.innerHTML = myMetas.length > 0 ? '' : '<option value="">No tienes metas activas</option>';
        myMetas.forEach(m => {
            let n = m.NombreMeta || Object.values(m)[2];
            comboMeta.innerHTML += `<option value="${n}">${n}</option>`;
        });
    }

    if(myMetas.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="padding:1rem;">
                <i class='bx bx-party' style="font-size:2rem;"></i>
                <p style="font-size:0.85rem;">No perteneces a ninguna meta activa.</p>
            </div>
        `;
        return;
    }

    let html = '';
    myMetas.forEach(m => {
        let vals = Object.values(m);
        let nombre = vals[2];
        let montoGlobal = parseFloat(vals[3] || 0);
        
        // Sumar TODAS las transacciones "aporte_meta" independientemente de que usuario la hizo
        let totalAportado = 0;
        transacciones.forEach(tx => {
            let tVals = Object.values(tx);
            let tConcept = String(tVals[1]).toLowerCase();
            let tMonto = parseFloat(tVals[2] || 0);
            let tTipo = String(tVals[3]).toLowerCase();
            
            if (tTipo === 'aporte_meta' && tConcept === String(nombre).toLowerCase()) {
                totalAportado += tMonto;
            }
        });

        let progress = montoGlobal > 0 ? (totalAportado / montoGlobal) * 100 : 0;
        if(progress > 100) progress = 100;
        
        let colorBar = 'var(--info)';
        if(progress >= 100) colorBar = 'var(--success)';
        else if(progress > 50) colorBar = '#10b981';

        html += `
            <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); padding: 1.2rem; border-radius: var(--border-radius-md);">
                <div style="display:flex; justify-content:space-between; margin-bottom: 0.6rem;">
                    <span style="font-weight:600; color:var(--text-primary); font-size:0.95rem;">${nombre}</span>
                    <span style="font-size:0.85rem; color:var(--text-secondary);">$${totalAportado.toLocaleString('en-US', {minimumFractionDigits:2})} <span style="font-size:0.7rem;">/ $${montoGlobal.toLocaleString('en-US')}</span></span>
                </div>
                <!-- CSS Math Bar -->
                <div style="width:100%; height:10px; background:rgba(0,0,0,0.3); border-radius:5px; overflow:hidden;">
                    <div style="width:${progress}%; height:100%; background:${colorBar}; transition: width 0.8s ease;"></div>
                </div>
                <div style="text-align:right; margin-top:0.4rem;">
                    <span style="font-size:0.7rem; color:var(--text-tertiary);">${progress.toFixed(1)}% Desbloqueado</span>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function renderMetas(metas) {
    const container = document.getElementById('metas-container');
    if(!container) return;

    // Solo se ven metas donde tú eres formalmente parte del equipo de red
    const myMetas = metas.filter(m => {
        let vals = Object.values(m);
        let parts = m.Participantes || vals[5] || '';
        return String(parts).toLowerCase().includes(userName.toLowerCase());
    });

    if(myMetas.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class='bx bx-party' style="font-size:3rem; color:var(--text-tertiary);"></i>
                <p>No estás participando en ninguna meta comunitaria conjunta actualmente.</p>
            </div>
        `;
        return;
    }

    let html = '';
    myMetas.forEach(m => {
        let vals = Object.values(m);
        let nombre = m.NombreMeta || vals[2];
        let monto = parseFloat(m.MontoObjetivo || vals[3] || 0);
        let meses = parseInt(m.Meses || vals[4] || 0);
        let partes = m.Participantes || vals[5] || 'Solitario';
        let cuota = parseFloat(m.CuotaMensual || vals[6] || 0);
        let parteArray = String(partes).split(',');
        let countUsrs = parteArray.length;
        
        let avatarLine = '';
        parteArray.forEach(p => {
             avatarLine += `<div style="width:28px; height:28px; border-radius:50%; background:var(--bg-card); display:inline-flex; align-items:center; justify-content:center; border:2px solid var(--border-glass); margin-left:-8px; font-size:0.7rem; font-weight:bold; overflow:hidden;"><i class='bx bxs-user'></i></div>`;
        });
        
        html += `
            <div class="card glass-panel" style="padding: 1.5rem; border-radius: var(--border-radius-md); background: linear-gradient(135deg, rgba(16, 185, 129, 0.05), rgba(16, 185, 129, 0.02)); border: 1px solid rgba(16, 185, 129, 0.15);">
                <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom:1rem;">
                    <div>
                        <h3 style="font-size: 1.25rem; color:var(--text-primary); margin-bottom:0.25rem;">${nombre}</h3>
                        <p style="color:var(--text-tertiary); font-size:0.8rem;"><i class='bx bx-time-five'></i> Objetivo a <strong>${meses} meses</strong></p>
                    </div>
                    <div style="background:rgba(16, 185, 129, 0.1); color:var(--success); padding:0.4rem 0.8rem; border-radius:1rem; font-weight:600; font-size:0.9rem;">
                        $${monto.toLocaleString('en-US')}
                    </div>
                </div>
                
                <div style="margin-bottom:1.5rem; padding: 0.8rem; background:rgba(255,255,255,0.02); border-radius:var(--border-radius-sm);">
                    <p style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:0.5rem;"><i class='bx bx-group'></i> Integrantes Red (${countUsrs}):</p>
                    <div style="display:flex; align-items:center; flex-wrap:wrap; margin-left:8px; line-height:28px;">
                        ${avatarLine}
                        <span style="font-size:0.75rem; color:var(--text-tertiary); margin-left:8px; text-transform:capitalize; padding-top:2px;">${String(partes).replace(/,/g, ', ')}</span>
                    </div>
                </div>
                
                <div style="border-top:1px solid rgba(255,255,255,0.1); padding-top:1rem; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:0.8rem; color:var(--text-secondary);">Obligación por Integrante:</span>
                    <span style="font-size:1.1rem; color:white; font-weight:600;">$${cuota.toLocaleString('en-US', {minimumFractionDigits: 2})} <span style="font-size:0.7rem; font-weight:400; color:var(--text-tertiary);">/ mens.</span></span>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function renderAdminUsers(usuarios) {
    const container = document.getElementById('users-container');
    if(!container) return;

    if(usuarios.length === 0) {
        container.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><p>Base de datos de usuarios vacía.</p></div>`;
        return;
    }

    let html = '';
    const reversedFormat = [...usuarios].reverse();
    
    reversedFormat.forEach(u => {
        let vals = Object.values(u);
        let rawFecha = u.Fecha || u.fecha || vals[0] || '';
        let nombreVal = u.Usuario || u.usuario || vals[1] || 'Usuario Desconocido';
        
        let fecha = rawFecha ? new Date(rawFecha).toLocaleDateString('es-ES') : 'Fecha Indefinida';
        if (fecha === 'Invalid Date') fecha = String(rawFecha).split('T')[0] || rawFecha;
        
        let safeName = String(nombreVal);
        let isSuper = safeName.toLowerCase() === 'admin';
        
        let buttonHTML = isSuper ? 
            `<p style="font-size:0.85rem; color:var(--success); font-weight:600; text-align:center;"><i class='bx bx-shield-quarter'></i> Super Administrador</p>` :
            `<button onclick="deleteUser('${safeName}')" class="btn" style="background:rgba(239,68,68,0.1); color:var(--danger); border:1px solid rgba(239,68,68,0.3); padding:0.6rem; border-radius:0.4rem; font-size:0.9rem; width:100%; cursor:pointer; font-weight:600;"><i class='bx bx-x-circle'></i> Eliminar Cuenta</button>`;

        html += `
            <div class="card glass-panel" style="padding: 1.5rem; border-radius: var(--border-radius-md); background: rgba(59, 130, 246, 0.05); border: 1px solid rgba(59, 130, 246, 0.15); display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                    <i class='bx bx-user-circle' style="font-size: 3rem; color: var(--info); margin-bottom:1rem;"></i>
                    <h3 style="font-size: 1.4rem; color:white; text-transform:capitalize;">${safeName}</h3>
                    <p style="color:var(--text-tertiary); font-size:0.85rem; margin-bottom:1rem;">Registrado el: ${fecha}</p>
                </div>
                <div style="margin-top: 1rem;">
                    ${buttonHTML}
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

function renderCards(tarjetas) {
    const container = document.getElementById('cards-container');
    const comboModal = document.getElementById('tx-tarjeta');
    const comboAporte = document.getElementById('aporte-tarjeta');
    
    const misTarjetas = tarjetas.filter(t => {
        let usr = t.Usuario || Object.values(t)[0] || '';
        return String(usr).toLowerCase() === String(userName).toLowerCase()
    });

    if(comboModal) {
        comboModal.innerHTML = `<option value="Efectivo">Efectivo / Ninguna</option>`;
        misTarjetas.forEach(t => {
            let nom = t.NombreTarjeta || Object.values(t)[1];
            comboModal.innerHTML += `<option value="${nom}">${nom}</option>`;
        });
    }

    if(comboAporte) {
        comboAporte.innerHTML = `<option value="Efectivo">Efectivo / Saldo General</option>`;
        misTarjetas.forEach(t => {
            let nom = t.NombreTarjeta || Object.values(t)[1];
            comboAporte.innerHTML += `<option value="${nom}">${nom}</option>`;
        });
    }

    if(!container) return;

    if(misTarjetas.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class='bx bx-credit-card'></i>
                <p>No tienes tarjetas creadas actualmente. Usa el botón superior para añadir una.</p>
            </div>
        `;
        return;
    }

    let html = '';
    misTarjetas.forEach(t => {
        let vals = Object.values(t);
        let userT = t.Usuario || vals[0];
        let nomT = t.NombreTarjeta || vals[1];

        html += `
            <div class="card glass-panel" style="padding: 1.5rem; border-radius: var(--border-radius-md); background: linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.01)); position: relative; overflow: hidden; border: 1px solid rgba(255,255,255,0.15);">
                <div style="position: absolute; top: -20px; right: -20px; font-size: 6rem; opacity: 0.05;"><i class='bx bxl-visa'></i></div>
                <div style="margin-bottom: 2rem;">
                    <i class='bx bx-chip' style="font-size: 2.2rem; color: #ffd700;"></i>
                </div>
                <h3 style="font-size: 1.25rem; font-weight: 500; letter-spacing: 1px; color: var(--text-primary); text-shadow: 0 2px 4px rgba(0,0,0,0.5);">${nomT}</h3>
                <p style="color: rgba(255,255,255,0.4); font-size: 0.8rem; margin-top: 0.75rem;">Añadida por ${userT}</p>
            </div>
        `;
    });
    container.innerHTML = html;
}

function renderData(data) {
    const listContainer = document.querySelector('.transaction-list');
    const balanceDisplay = document.querySelector('.balance-amount');
    if(!listContainer) return;
    
    const myData = data.filter(item => {
        let usr = item.Usuario || item.usuario || Object.values(item)[5] || '';
        return String(usr).toLowerCase() === String(userName).toLowerCase()
    });

    if(!Array.isArray(myData) || myData.length === 0) {
        listContainer.innerHTML = `
            <div class="empty-state">
                <i class='bx bx-receipt'></i>
                <p>No tienes transacciones registradas a tu nombre.</p>
            </div>
        `;
        animateBalance(balanceDisplay, 0);
        return;
    }

    let totalBalance = 0;
    let html = '';
    const reversedData = [...myData].reverse();

    reversedData.forEach(item => {
        let vals = Object.values(item);
        let fechaI = item.Fecha || item.fecha || vals[0];
        let concatI = item.Concepto || item.concepto || vals[1];
        let montoI = item.Monto || item.monto || vals[2];
        let tipoI = item.Tipo || item.tipo || vals[3];
        let tarI = item.Tarjeta || item.tarjeta || vals[4];

        const montoNum = parseFloat(montoI || 0);
        const isIngreso = String(tipoI).toLowerCase() === 'ingreso';
        const isAporte = String(tipoI).toLowerCase() === 'aporte_meta';
        
        if (isIngreso) {
            totalBalance += montoNum;
        } else if (isAporte) {
            totalBalance -= montoNum; // El dinero cruza tu bóveda hacia la meta
        } else {
            totalBalance -= montoNum; // Un simple gasto
        }

        let iconClass = isIngreso ? 'bx-briefcase' : 'bx-cart';
        let colorClass = isIngreso ? 'income-tx' : 'expense-tx';
        let amountClass = isIngreso ? 'positive' : 'negative';
        let sign = isIngreso ? '+' : '-';
        
        if (isAporte) {
            iconClass = 'bx-coin-stack';
            colorClass = 'expense-tx'; // Visualmente deducido
            amountClass = 'negative';
            sign = '-';
            concatI = `Inversión: Meta ${concatI}`;
        }
        
        let fechaFormat = 'Sin fecha';
        if(fechaI) {
            const dateObj = new Date(fechaI);
            fechaFormat = dateObj.toLocaleDateString('es-ES', {day: '2-digit', month: 'short', year: 'numeric'});
        }

        const tarjetaText = tarI ? `<i class='bx bx-credit-card'></i> ${tarI}` : `<i class='bx bx-money'></i> Efectivo`;

        html += `
            <div class="transaction-item">
                <div class="tx-icon ${colorClass}"><i class='bx ${iconClass}'></i></div>
                <div class="tx-details">
                    <h4 style="font-weight:600;">${concatI || 'Sin concepto'}</h4>
                    <p>${fechaFormat} • <span style="opacity:0.8; font-weight:500;">${tarjetaText}</span></p>
                </div>
                <div class="tx-amount ${amountClass}">${sign}$${montoNum.toFixed(2)}</div>
            </div>
        `;
    });

    listContainer.innerHTML = html;
    animateBalance(balanceDisplay, totalBalance);
}

function animateBalance(element, target) {
    if(!element) return;
    const duration = 1000;
    let currentString = element.textContent.replace(/[$,]/g, "");
    let current = parseFloat(currentString) || 0;
    
    if (Math.abs(target - current) < 0.1) {
        element.textContent = '$' + target.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return;
    }

    const increment = (target - current) / (duration / 16); 

    const updateNumber = () => {
        current += increment;
        
        if ((increment > 0 && current < target) || (increment < 0 && current > target)) {
            element.textContent = '$' + current.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            requestAnimationFrame(updateNumber);
        } else {
            element.textContent = '$' + target.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
    };
    updateNumber();
}
