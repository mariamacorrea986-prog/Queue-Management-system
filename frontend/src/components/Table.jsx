import Spinner from './Spinner'

// Props:
//   columns  - [{ key, header, render? }]. render(row) lets a column show a badge, a button, etc.
//   rows     - the data (always from the API)
//   rowKey   - the field that is unique per row (default "id")
//   loading  - shows a spinner instead of the rows
//   emptyMessage - shown when there is nothing to list (an "empty state", not a blank screen)
export default function Table({ columns, rows, rowKey = 'id', loading = false, emptyMessage = 'Nothing to show yet.' }) {
  if (loading) {
    return (
      <div className="flex justify-center rounded-lg border border-slate-200 bg-white py-10">
        <Spinner />
      </div>
    )
  }

  if (rows.length === 0) {
    return <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-slate-500">{emptyMessage}</div>
  }

  return (
    // overflow-x-auto: on a narrow phone the table scrolls sideways instead of breaking the page.
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className="px-4 py-3">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row[rowKey]}>
              {columns.map((column) => (
                <td key={column.key} className="whitespace-nowrap px-4 py-3">
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
