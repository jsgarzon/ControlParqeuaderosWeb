/**
 * Paginación para tablas. Textos en español.
 * Uso consistente en tablas de Usuarios, Ciudad y Barrios.
 */
import React from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "./TablePagination.css";

function TablePagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  totalItems = 0,
  pageSize = 10,
  className = "",
}) {
  if (totalPages <= 1) return null;

  const from = (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, totalItems);
  const goPrev = (e) => {
    e.preventDefault();
    if (currentPage > 1) onPageChange(currentPage - 1);
  };
  const goNext = (e) => {
    e.preventDefault();
    if (currentPage < totalPages) onPageChange(currentPage + 1);
  };

  return (
    <div className={`table-pagination ${className}`.trim()}>
      <span className="table-pagination__info">
        Página {currentPage} de {totalPages}
        {totalItems > 0 && (
          <span className="table-pagination__range">
            {" "}
            · Registros {from}-{to} de {totalItems}
          </span>
        )}
      </span>
      <nav className="table-pagination__nav" aria-label="Paginación de la tabla">
        <button
          type="button"
          className="table-pagination__btn"
          disabled={currentPage <= 1}
          onClick={goPrev}
          aria-label="Página anterior"
        >
          <FaChevronLeft aria-hidden />
          <span className="table-pagination__btn-text">Anterior</span>
        </button>
        <span className="table-pagination__current">
          {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          className="table-pagination__btn"
          disabled={currentPage >= totalPages}
          onClick={goNext}
          aria-label="Página siguiente"
        >
          <span className="table-pagination__btn-text">Siguiente</span>
          <FaChevronRight aria-hidden />
        </button>
      </nav>
    </div>
  );
}

export default TablePagination;
