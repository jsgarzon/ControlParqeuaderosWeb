import React, { useState, useEffect, useMemo } from "react";
import { Card, Table } from "react-bootstrap";

import * as CategoriasParqueaderoService from "services/CategoriasParqueaderoService";
import { useTableColor } from "context/TableColorContext";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import TableToolbar from "components/TableToolbar/TableToolbar";
import TablePagination from "components/TablePagination/TablePagination";
import "pages/Admin/Usuarios/usuarios-tabla.css";

const tableStyles = { fontSize: "13px" };
const rowOdd = { backgroundColor: "#fff" };
const PAGE_SIZE = 10;

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function tablaPalette(hex) {
  const [r, g, b] = hexToRgb(hex);
  const rgba = (a) => `rgba(${r},${g},${b},${a})`;
  const dark = [Math.max(0, r * 0.55), Math.max(0, g * 0.55), Math.max(0, b * 0.55)];
  return {
    headerBg: rgba(0.14),
    headerText: `rgb(${dark[0]},${dark[1]},${dark[2]})`,
    border: rgba(0.4),
    borderLight: rgba(0.2),
    rowEven: rgba(0.08),
    hover: rgba(0.22),
  };
}

const cell = (val) => (val != null && val !== "" ? String(val) : "—");

function CategoriaParqueaderoForm() {
  const { tableColor } = useTableColor();
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const palette = useMemo(() => tablaPalette(tableColor), [tableColor]);
  const theadStyle = useMemo(
    () => ({
      backgroundColor: palette.headerBg,
      color: palette.headerText,
      fontSize: "12px",
      fontWeight: 600,
      textAlign: "center",
      borderBottom: `1px solid ${palette.border}`,
    }),
    [palette]
  );
  const rowEven = useMemo(() => ({ backgroundColor: palette.rowEven }), [palette]);

  const filtered = useMemo(() => {
    if (!searchText.trim()) return categorias;
    const q = searchText.trim().toLowerCase();
    return categorias.filter((c) => {
      const id = (c.idCategoriaParqueadero ?? c.IdCategoriaParqueadero ?? "").toString().toLowerCase();
      const nombre = (c.nombreCategoria ?? c.NombreCategoria ?? "").toString().toLowerCase();
      return id.includes(q) || nombre.includes(q);
    });
  }, [categorias, searchText]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    CategoriasParqueaderoService.getAll()
      .then((data) => {
        if (!cancelled) {
          setCategorias(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Error al cargar categorías");
          setCategorias([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <Card>
        <Card.Header>
          <Card.Title as="h4">Categorías de parqueadero</Card.Title>
        </Card.Header>
        <Card.Body className="text-center py-5">Cargando categorías...</Card.Body>
      </Card>
    );
  }

  return (
    <>
      <style>{`
        .usuarios-tabla.usuarios-tabla-dinamica thead th { border-bottom-color: ${palette.border} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody td { border-bottom-color: ${palette.borderLight} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody tr:hover { background-color: ${palette.hover} !important; }
      `}</style>
      <Card>
        <Card.Header>
          <Card.Title as="h4">Categorías de parqueadero</Card.Title>
          <p className="card-category mb-0">
            Catálogo de categorías para clasificar parqueaderos (carga masiva: id o nombre).
          </p>
        </Card.Header>
        <Card.Body className="table-full-width table-responsive px-0">
          <TableToolbar
            value={searchText}
            onChange={setSearchText}
            totalFiltered={filtered.length}
            currentPage={currentPage}
            pageSize={PAGE_SIZE}
          />
          <Table
            responsive
            style={tableStyles}
            className="usuarios-tabla usuarios-tabla-dinamica mb-0"
          >
            <thead>
              <tr>
                <th style={theadStyle}>Id</th>
                <th style={theadStyle}>Nombre</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan="2" className="text-center text-muted py-4">
                    {searchText.trim() ? "No hay resultados" : "No hay categorías registradas"}
                  </td>
                </tr>
              ) : (
                paginated.map((c, index) => {
                  const id = c.idCategoriaParqueadero ?? c.IdCategoriaParqueadero;
                  const nombre = c.nombreCategoria ?? c.NombreCategoria ?? "";
                  return (
                    <tr key={id} style={index % 2 === 0 ? rowEven : rowOdd}>
                      <td>{cell(id)}</td>
                      <td>{cell(nombre)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
          <TablePagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
          />
        </Card.Body>
      </Card>
      <ApiErrorModal message={error} onClose={() => setError(null)} />
    </>
  );
}

export default CategoriaParqueaderoForm;
