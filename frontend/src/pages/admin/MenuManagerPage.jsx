import { useState } from 'react'

import DataTable from '../../components/admin/DataTable'
import MenuItemModal from '../../components/admin/MenuItemModal'
import PageTitle from '../../components/admin/PageTitle'
import Panel from '../../components/admin/Panel'
import PriceAdjustModal from '../../components/admin/PriceAdjustModal'
import Button from '../../components/common/Button'
import Loader from '../../components/common/Loader'
import SearchBox from '../../components/common/SearchBox'
import SpeechBubble from '../../components/common/SpeechBubble'
import Toggle from '../../components/common/Toggle'
import { useDeleteMenuItemMutation, useGetAdminMenuQuery, useUpdateMenuItemMutation } from '../../features/menu/menuApi'
import { useAction } from '../../hooks/useAction'
import { money } from '../../utils/format'
import { art, CATEGORY_LABELS, filterMenu, itemArt, MENU_GROUPS } from '../../utils/menu'
import './MenuManagerPage.css'

export default function MenuManagerPage() {
  const run = useAction()
  const [group, setGroup] = useState(null)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const { data: menu, error, refetch } = useGetAdminMenuQuery()
  const [update] = useUpdateMenuItemMutation()
  const [remove] = useDeleteMenuItemMutation()
  if (!menu) return <Loader error={error} onRetry={refetch} />

  const visible = filterMenu(menu, group, search)
  const best = menu.reduce((a, b) => (b.sold_today * b.price > (a ? a.sold_today * a.price : 0) ? b : a), null)
  const close = () => setModal(null)
  const deleteItem = (item) => {
    if (window.confirm(`Delete ${item.name}? Old orders and receipts will keep its name.`)) {
      run(remove(item.id), `${item.name} deleted`)
    }
  }

  return (
    <>
      <PageTitle icon="nav-bowl" title="MENU MANAGER" text="Manage items, prices, and availability. Keep the canteen delicious! 😋">
        <img src={art('bowl-samosa')} alt="" />
        <Button variant="orange" size="lg" onClick={() => setModal({ type: 'item' })}>
          + Add New Item ✏️
        </Button>
      </PageTitle>

      <Panel className="menu-manager__filters">
        <SearchBox value={search} onChange={setSearch} placeholder="Search menu items..." />
        <div role="group" aria-label="Category">
          {[{ key: null, label: 'All Items' }, ...MENU_GROUPS].map((g) => (
            <button key={g.label} type="button" aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>
              {g.art && <img src={art(g.art)} alt="" />}
              {g.label} ({filterMenu(menu, g.key, '').length})
            </button>
          ))}
        </div>
      </Panel>

      <div className="menu-manager__grid">
        <Panel>
          <DataTable head={['', 'Item Name', 'Category', 'Price', 'Prep Time', "Today's Sold", 'In Stock?', 'Actions']}
            empty="No items found">
            {visible.map((item) => (
              <tr key={item.id}>
                <td>
                  <img className="menu-manager__pic" src={itemArt(item)} alt="" loading="lazy" />
                </td>
                <td>
                  <strong>{item.name}</strong>
                </td>
                <td>{CATEGORY_LABELS[item.category]}</td>
                <td>{money(item.price)}</td>
                <td>{item.prep_time_mins} mins</td>
                <td>{item.sold_today} sold</td>
                <td>
                  <Toggle tone="stock" label={`${item.name} in stock`} checked={item.is_in_stock}
                    onChange={(is_in_stock) =>
                      run(update({ id: item.id, is_in_stock }), `${item.name} is ${is_in_stock ? 'back in stock' : 'sold out'}`)
                    } />
                </td>
                <td>
                  <div className="table__actions">
                    <Button size="sm" variant="outline" onClick={() => setModal({ type: 'item', item })}>
                      Edit ✏️
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => deleteItem(item)}>
                      Delete 🗑️
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </DataTable>
        </Panel>
        <div className="menu-manager__side">
          <Panel title="Quick Pricing Tool 💸">
            <Button variant="soft" onClick={() => setModal({ type: 'price' })}>
              Bulk Chai Price Adjuster
            </Button>
            <Button variant="soft" onClick={() => setModal({ type: 'happy' })}>
              Happy Hour Discounts 🕒
            </Button>
          </Panel>
          <SpeechBubble image="chai-pencil">Don&apos;t forget to add more ginger! 🫚</SpeechBubble>
          <Panel title="Top Earner Today:">
            <strong>{best ? `${best.name} ☕✨` : 'No sales yet'}</strong>
          </Panel>
        </div>
      </div>

      {modal?.type === 'item' && <MenuItemModal item={modal.item} onClose={close} />}
      {(modal?.type === 'price' || modal?.type === 'happy') && (
        <PriceAdjustModal happyHour={modal.type === 'happy'} menu={menu} onClose={close} />
      )}
    </>
  )
}
