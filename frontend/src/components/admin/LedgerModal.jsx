import { useGetTransactionsQuery } from '../../features/khata/khataApi'
import { dateTime, money } from '../../utils/format'
import Loader from '../common/Loader'
import Modal from '../common/Modal'
import DataTable from './DataTable'
import './LedgerModal.css'

export default function LedgerModal({ company, onClose }) {
  const { data, error, refetch } = useGetTransactionsQuery(company.id)
  return (
    <Modal wide title={`${company.company_name} 📒`} onClose={onClose}>
      <p>
        Balance <strong>{money(company.current_balance)}</strong> of {money(company.credit_limit)} limit. Latest 50 entries:
      </p>
      {data ? (
        <DataTable head={['Date', 'Note', 'Charged', 'Paid', 'Balance']} empty="No entries yet">
          {data.map((t) => (
            <tr key={t.id}>
              <td>{dateTime(t.created_at)}</td>
              <td>{t.note}</td>
              <td>{t.entry_type === 'DEBIT' && money(t.amount)}</td>
              <td className="ledger__paid">{t.entry_type === 'CREDIT' && money(t.amount)}</td>
              <td>{money(t.balance_after)}</td>
            </tr>
          ))}
        </DataTable>
      ) : (
        <Loader error={error} onRetry={refetch} />
      )}
    </Modal>
  )
}
