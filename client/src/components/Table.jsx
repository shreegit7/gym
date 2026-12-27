export function Table({ columns = [], rows = [], keyField = 'id', empty = 'No records yet' }) {
  if (!rows.length) return <div className="table-empty">{empty}</div>
  return <div className="table-scroll"><table className="data-table"><thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={row[keyField] ?? index}>{columns.map((column) => <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>)}</tbody></table></div>
}
