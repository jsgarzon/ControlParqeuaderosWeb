import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "react-bootstrap";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import MessageModal from "components/MessageModal/MessageModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
import * as SorteoAdminService from "services/SorteoAdminService";
import SorteoConvocatoriaForm from "pages/Admin/Parqueaderos/SorteoConvocatoriaForm";
import SorteoConvocatoriaDetallePanel from "pages/Admin/Parqueaderos/SorteoConvocatoriaDetallePanel";
import SorteoConvocatoriasTable from "pages/Admin/Parqueaderos/SorteoConvocatoriasTable";
import "pages/Admin/Usuarios/usuarios-tabla.css";

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function tablaPalette(hex) {
  const [r, g, b] = hexToRgb(hex);
  const rgba = (a) => `rgba(${r},${g},${b},${a})`;
  const dark = [Math.max(0, r * 0.55), Math.max(0, g * 0.55), Math.max(0, b * 0.55)];
  const darker = [Math.max(0, r * 0.78), Math.max(0, g * 0.78), Math.max(0, b * 0.78)];
  return {
    headerBg: rgba(0.14),
    headerText: `rgb(${dark[0]},${dark[1]},${dark[2]})`,
    border: rgba(0.4),
    borderLight: rgba(0.2),
    rowEven: rgba(0.08),
    hover: rgba(0.22),
    editButton: `rgb(${darker[0]},${darker[1]},${darker[2]})`,
    editButtonHover: rgba(0.12),
  };
}

const TITULOS = {
  lista: "Sorteos",
  nuevo: "Nuevo sorteo",
  editar: "Editar sorteo",
  detalle: "Detalle del sorteo",
};

const SUBTITULOS = {
  lista: "Listado de sorteos del conjunto",
  nuevo: "Complete los datos y pulse «Crear sorteo» para registrar la convocatoria",
  editar: "Modifique los datos del sorteo y pulse «Actualizar sorteo»",
  detalle: "Inscritos o resultado según el estado del sorteo",
};

function SorteoConvocatoriasPage() {
  const { tableColor } = useTableColor();
  const palette = useMemo(() => tablaPalette(tableColor), [tableColor]);
  const nuevoButtonStyle = getButtonStyle(tableColor);
  const theadStyle = useMemo(
    () => ({
      backgroundColor: palette.headerBg,
      color: palette.headerText,
      fontSize: "12px",
      fontWeight: 600,
      textAlign: "left",
      borderBottom: `1px solid ${palette.border}`,
    }),
    [palette]
  );
  const rowEven = useMemo(() => ({ backgroundColor: palette.rowEven }), [palette]);
  const rowOdd = { backgroundColor: "#fff" };

  const [vista, setVista] = useState("lista");
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [convocatorias, setConvocatorias] = useState([]);
  const [error, setError] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ show: false, id: null, nombre: "" });
  const [showDeletedModal, setShowDeletedModal] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const data = await SorteoAdminService.listarConvocatorias();
      setConvocatorias(Array.isArray(data) ? data : []);
      setError(null);
    } catch (e) {
      setConvocatorias([]);
      setError(e.message || "Error al cargar sorteos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const volverLista = () => {
    setVista("lista");
    setSelectedId(null);
  };

  const onGuardado = async () => {
    await cargar();
    volverLista();
  };

  const abrirNuevo = () => {
    setSelectedId(null);
    setVista("nuevo");
  };

  const abrirEditar = (c) => {
    setSelectedId(c.idSorteoConvocatoria);
    setVista("editar");
  };

  const abrirDetalle = (c) => {
    setSelectedId(c.idSorteoConvocatoria);
    setVista("detalle");
  };

  const abrirEliminar = (c) => {
    setDeleteModal({
      show: true,
      id: c.idSorteoConvocatoria,
      nombre: c.nombre || "",
    });
  };

  const confirmEliminar = async () => {
    const { id } = deleteModal;
    setDeleteModal({ show: false, id: null, nombre: "" });
    if (!id) return;
    try {
      await SorteoAdminService.eliminarConvocatoria(id);
      setShowDeletedModal(true);
      await cargar();
      if (selectedId === id) volverLista();
    } catch (e) {
      setError(e.message || "No se pudo eliminar el sorteo.");
    }
  };

  return (
    <>
      <style>{`
        .usuarios-tabla.usuarios-tabla-dinamica thead th { border-bottom-color: ${palette.border} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody td { border-bottom-color: ${palette.borderLight} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody tr:hover { background-color: ${palette.hover} !important; }
        .usuarios-btn-editar:hover {
          background-color: ${palette.editButtonHover} !important;
          border-color: ${palette.editButton} !important;
          color: ${palette.editButton} !important;
        }
      `}</style>
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <Card.Title as="h4">{TITULOS[vista] || TITULOS.lista}</Card.Title>
            <p className="card-category mb-0">{SUBTITULOS[vista] || SUBTITULOS.lista}</p>
          </div>
          {vista === "lista" ? (
            <button
              type="button"
              className="btn btn-primary btn-fill"
              style={{
                backgroundColor: nuevoButtonStyle.backgroundColor,
                borderColor: nuevoButtonStyle.borderColor,
                color: nuevoButtonStyle.color,
              }}
              onClick={abrirNuevo}
            >
              Nuevo sorteo&nbsp;+
            </button>
          ) : (
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={volverLista}>
              Volver al listado
            </button>
          )}
        </Card.Header>
        <Card.Body className={vista === "lista" ? "table-full-width table-responsive px-0" : ""}>
          {vista === "lista" && (
            <SorteoConvocatoriasTable
              convocatorias={convocatorias}
              loading={loading}
              theadStyle={theadStyle}
              rowEven={rowEven}
              rowOdd={rowOdd}
              editButtonColor={palette.editButton}
              onVer={abrirDetalle}
              onEditar={abrirEditar}
              onEliminar={abrirEliminar}
            />
          )}
          {vista === "nuevo" && (
            <SorteoConvocatoriaForm onSuccess={onGuardado} onCancel={volverLista} />
          )}
          {vista === "editar" && selectedId != null && (
            <SorteoConvocatoriaForm
              convocatoriaId={selectedId}
              onSuccess={onGuardado}
              onCancel={volverLista}
            />
          )}
          {vista === "detalle" && selectedId != null && (
            <SorteoConvocatoriaDetallePanel
              idSorteoConvocatoria={selectedId}
              theadStyle={theadStyle}
              rowEven={rowEven}
              rowOdd={rowOdd}
              editButtonColor={palette.editButton}
            />
          )}
        </Card.Body>
      </Card>

      <ConfirmModal
        isOpen={deleteModal.show}
        toggle={() => setDeleteModal({ show: false, id: null, nombre: "" })}
        title="Confirmar eliminar sorteo"
        primaryLabel="Aceptar"
        onPrimaryClick={confirmEliminar}
        secondaryLabel="Cancelar"
      >
        ¿Confirma eliminar el sorteo <strong>{deleteModal.nombre || deleteModal.id}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showDeletedModal}
        onClose={() => setShowDeletedModal(false)}
        title="Sorteo eliminado"
        buttonLabel="Aceptar"
      >
        El sorteo ha sido eliminado correctamente.
      </MessageModal>

      <ApiErrorModal message={error} onClose={() => setError(null)} />
    </>
  );
}

export default SorteoConvocatoriasPage;
