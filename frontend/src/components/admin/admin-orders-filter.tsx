import { ordersActions, ordersSelector } from '@slices/orders'
import { useActionCreators, useDispatch, useSelector } from '@store/hooks'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { FiltersOrder } from '../../services/slice/orders/type'
import { fetchOrdersWithFilters } from '../../services/slice/orders/thunk'
import { AppRoute } from '../../utils/constants'
import { StatusType } from '../../utils/types'
import Filter from '../filter'
import styles from './admin.module.scss'
import { ordersFilterFields } from './helpers/ordersFilterFields'

export default function AdminFilterOrders() {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const [_, setSearchParams] = useSearchParams()

    const { updateFilter, clearFilters } = useActionCreators(ordersActions)
    const filterOrderOption = useSelector(ordersSelector.selectFilterOption)

    const handleFilter = (filters: Record<string, unknown>) => {
        const orderFilters: Partial<FiltersOrder> = {}
        const dateFields = ['orderDateFrom', 'orderDateTo'] as const
        dateFields.forEach((field) => {
            const value = filters[field]
            if (typeof value === 'string') {
                orderFilters[field] = value
            }
        })

        const amountFields = ['totalAmountFrom', 'totalAmountTo'] as const
        amountFields.forEach((field) => {
            const value = filters[field]
            if (typeof value === 'number') {
                orderFilters[field] = value
            } else if (typeof value === 'string' && value !== '') {
                orderFilters[field] = Number(value)
            }
        })

        const selectedStatus = filters.status
        const status =
            typeof selectedStatus === 'object' &&
            selectedStatus !== null &&
            'value' in selectedStatus
                ? selectedStatus.value
                : selectedStatus
        if (
            typeof status === 'string' &&
            (status === '' || Object.values(StatusType).includes(status as StatusType))
        ) {
            orderFilters.status = status as FiltersOrder['status']
        }
        dispatch(updateFilter(orderFilters))

        const queryParams: { [key: string]: string } = {}
        Object.entries(filters).forEach(([key, value]) => {
            if (value) {
                const filterValue =
                    typeof value === 'object' &&
                    value !== null &&
                    'value' in value
                        ? value.value
                        : value
                if (
                    typeof filterValue === 'string' ||
                    typeof filterValue === 'number'
                ) {
                    queryParams[key] = filterValue.toString()
                }
            }
        })
        setSearchParams(queryParams)
        navigate(
            `${AppRoute.AdminOrders}?${new URLSearchParams(queryParams).toString()}`
        )
    }

    const handleClearFilters = () => {
        dispatch(clearFilters())
        setSearchParams({})
        dispatch(fetchOrdersWithFilters({}))
        navigate(AppRoute.AdminOrders)
    }

    return (
        <>
            <h2 className={styles.admin__title}>Фильтры</h2>
            <Filter
                fields={ordersFilterFields}
                onFilter={handleFilter}
                onClear={handleClearFilters}
                defaultValue={filterOrderOption}
            />
        </>
    )
}
