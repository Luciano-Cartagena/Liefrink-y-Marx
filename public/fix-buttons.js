// Fix para hacer las funciones globales
window.editMaintenance = function(id) {
    console.log('Edit maintenance:', id);
    
    // Buscar el mantenimiento en la lista
    const maintenance = window.maintenances?.find(m => m.id === id);
    
    if (!maintenance) {
        alert('Mantenimiento no encontrado');
        return;
    }
    
    // Abrir modal de edición
    window.isEditing = true;
    const modal = document.getElementById('maintenance-modal');
    const modalTitle = document.getElementById('modal-title');
    
    modalTitle.textContent = 'Editar Mantenimiento';
    
    // Llenar el formulario con los datos existentes
    document.getElementById('maintenance-id').value = maintenance.id;
    document.getElementById('maintenance-client').value = maintenance.clientId;
    document.getElementById('maintenance-technician').value = maintenance.tecnicoAsignado || '';
    document.getElementById('maintenance-month').value = maintenance.mes;
    document.getElementById('maintenance-status').value = maintenance.estado;
    document.getElementById('maintenance-description').value = maintenance.descripcionTrabajo || '';
    document.getElementById('maintenance-remito').value = maintenance.numeroRemito || '';
    document.getElementById('maintenance-observations').value = maintenance.observaciones || '';
    
    if (maintenance.fechaProgramada) {
        document.getElementById('maintenance-date').value = new Date(maintenance.fechaProgramada).toISOString().split('T')[0];
    }
    
    if (maintenance.fechaRealizada) {
        document.getElementById('maintenance-completed-date').value = new Date(maintenance.fechaRealizada).toISOString().split('T')[0];
    }
    
    modal.classList.remove('hidden');
};

window.deleteMaintenance = async function(id) {
    console.log('Delete maintenance:', id);
    
    if (!confirm('¿Estás seguro de que quieres eliminar este mantenimiento?')) {
        return;
    }
    
    try {
        const response = await fetch(`http://localhost:3000/mantenimientos/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            
            // Mostrar mensaje de éxito
            if (window.showMessage) {
                window.showMessage(data.message, 'success');
            } else {
                alert('Mantenimiento eliminado exitosamente');
            }
            
            // Recargar datos
            if (window.loadMaintenances) {
                await window.loadMaintenances();
            }
            if (window.loadStats) {
                await window.loadStats();
            }
        } else {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Error al eliminar mantenimiento');
        }
        
    } catch (error) {
        console.error('Error eliminando mantenimiento:', error);
        alert('Error al eliminar mantenimiento: ' + error.message);
    }
};