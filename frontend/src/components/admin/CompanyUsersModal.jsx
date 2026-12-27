import { useGetUsersQuery } from '../../features/customers/customersApi'
import { phone } from '../../utils/format'
import Button from '../common/Button'
import Loader from '../common/Loader'
import Modal from '../common/Modal'
import DataTable from './DataTable'
import './CompanyUsersModal.css'

export default function CompanyUsersModal({ company, onEdit, onAdd, onClose }) {
  const { data, error, refetch } = useGetUsersQuery({ company_id: company.id, limit: 500 })
  return (
    <Modal wide title={`${company.company_name} users 👥`} onClose={onClose}>
      <Button variant="orange" className="company-users__add" onClick={onAdd}>
        + Add Khata User
      </Button>
      {data ? (
        <DataTable head={['Name', 'Access Name', 'Mobile', 'Status', 'Actions']} empty="No users yet">
          {data.items.map((user) => (
            <tr key={user.id}>
              <td>
                <strong>{user.full_name}</strong>
              </td>
              <td>{user.access_name}</td>
              <td>{phone(user.mobile_number)}</td>
              <td>{user.is_blocked ? '🚫 Blocked' : '✓ Active'}</td>
              <td>
                <Button size="sm" variant="outline" onClick={() => onEdit(user)}>
                  Edit
                </Button>
              </td>
            </tr>
          ))}
        </DataTable>
      ) : (
        <Loader error={error} onRetry={refetch} />
      )}
    </Modal>
  )
}
