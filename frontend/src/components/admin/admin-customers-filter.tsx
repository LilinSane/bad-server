import { useActionCreators, useDispatch, useSelector } from '@store/hooks'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
    customersActions,
    customersSelector,
} from '../../services/slice/customers'
import { FiltersCustomers } from '../../services/slice/customers/type'
import { fetchCustomersWithFilters } from '../../services/slice/customers/thunk'
import { AppRoute } from '../../utils/constants'
import Filter from '../filter'
import styles from './admin.module.scss'
import { customersFilterFields } from './helpers/customersFilterFields'

export default function AdminFilterCustomers() {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const [_, setSearchParams] = useSearchParams()
    const { updateFilter, clearFilters } = useActionCreators(customersActions)
    const filterCustomersOption = useSelector(
        customersSelector.selectFilterOption
    )
    const handleFilter = (filters: Record<string, unknown>) => {
        const customerFilters: Partial<FiltersCustomers> = {}
        const dateFields = [
            'registrationDateFrom',
            'registrationDateTo',
            'lastOrderDateFrom',
            'lastOrderDateTo',
        ] as const
        dateFields.forEach((field) => {
            const value = filters[field]
            if (typeof value === 'string') {
                customerFilters[field] = value
            }
        })

        const numberFields = [
            'totalAmountFrom',
            'totalAmountTo',
            'orderCountFrom',
            'orderCountTo',
        ] as const
        numberFields.forEach((field) => {
            const value = filters[field]
            if (typeof value === 'number') {
                customerFilters[field] = value
            } else if (typeof value === 'string' && value !== '') {
                customerFilters[field] = Number(value)
            }
        })
        dispatch(updateFilter(customerFilters))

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
            `${AppRoute.AdminCustomers}?${new URLSearchParams(
                queryParams
            ).toString()}`
        )
    }

    const handleClearFilters = () => {
        dispatch(clearFilters())
        setSearchParams({})
        dispatch(fetchCustomersWithFilters({}))
        navigate(AppRoute.AdminCustomers)
    }

    return (
        <>
            <h2 className={styles.admin__title}>Фильтры</h2>
            <Filter
                fields={customersFilterFields}
                onFilter={handleFilter}
                defaultValue={filterCustomersOption}
                onClear={handleClearFilters}
            />
        </>
    )
}
