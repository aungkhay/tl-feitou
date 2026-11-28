<template>
    <div class="px-2 py-3">

        <div class="mb-2 border px-2 pt-3 pb-2 rounded">
            <v-row dense>
                <v-col cols="12" sm="2">
                    <v-autocomplete
                        v-model="filters.group_nickname"
                        :items="groups"
                        item-title="group_nickname"
                        item-value="group_nickname"
                        label="选择操作台"
                        density="compact"
                        variant="outlined"
                        hide-details
                        clearable
                        @click:append-inner="filters.group_nickname = null"
                        autocomplete="off"
                    >
                        <template #item="{ props }">
                            <v-list-item v-bind="props" density="compact" />
                        </template>                    
                    </v-autocomplete>
                </v-col>
                <v-col cols="12" sm="2">
                    <v-menu
                        v-model="fromDateMenu"
                        :close-on-content-click="false"
                        transition="scale-transition"
                    >
                        <template #activator="{ props }">
                            <v-text-field
                                v-bind="props"
                                label="开始时间"
                                variant="outlined"
                                density="compact"
                                readonly
                                :model-value="formattedDate(filters.start_date, filters.start_time)"
                                hide-details
                            ></v-text-field>
                        </template>

                        <div class="bg-blue-lighten-4">
                            <div class="d-flex">
                                <v-date-picker 
                                    v-model="filters.start_date" 
                                    color="primary" 
                                    bg-color="blue-lighten-4"
                                />
                                <v-time-picker 
                                    v-model="filters.start_time" 
                                    use-seconds 
                                    format="24hr" 
                                    color="primary" 
                                    bg-color="blue-lighten-4"
                                />
                            </div>
                            <div class="d-flex justify-end mb-2 mr-2">
                                <v-btn text color="primary" variant="tonal" @click="fromDateMenu = false">确定</v-btn>
                            </div>
                        </div>
                    </v-menu>
                </v-col>
                <v-col cols="12" sm="2">
                    <v-menu
                        v-model="toDateMenu"
                        :close-on-content-click="false"
                        transition="scale-transition"
                    >
                        <template #activator="{ props }">
                            <v-text-field
                                v-bind="props"
                                label="结束时间"
                                variant="outlined"
                                density="compact"
                                readonly
                                :model-value="formattedDate(filters.end_date, filters.end_time)"
                                hide-details
                            ></v-text-field>
                        </template>

                        <div class="bg-blue-lighten-4">
                            <div class="d-flex">
                                <v-date-picker 
                                    v-model="filters.end_date" 
                                    color="primary" 
                                    bg-color="blue-lighten-4"
                                />
                                <v-time-picker 
                                    v-model="filters.end_time" 
                                    use-seconds 
                                    format="24hr" 
                                    color="primary" 
                                    bg-color="blue-lighten-4"
                                />
                            </div>
                            <div class="d-flex justify-end mb-2 mr-2">
                                <v-btn text color="primary" variant="tonal" @click="toDateMenu = false">确定</v-btn>
                            </div>
                        </div>
                    </v-menu>
                </v-col>
                <v-col cols="12" sm="2">
                    <div class="d-flex">
                        <div class="w-50 pr-1">
                            <v-btn color="primary" @click="getRecords" block><v-icon>mdi-magnify</v-icon> 查询</v-btn>
                        </div>
                        <div class="w-50 pl-1">
                            <v-btn color="success" block @click="exportTable" :loading="isExporting"><v-icon>mdi-file-excel</v-icon> 导出报表</v-btn>
                        </div>
                    </div>
                </v-col>
            </v-row>
        </div>

        <v-data-table-server
            ref="tableRef"
            fixed-header
            v-model:page="page"
            v-model:items-per-page="perPage"
            :headers="headers"
            :items="records"
            :items-length="total"
            :loading="loading"
            density="compact"
            class="table1"
            hide-default-footer
            :items-per-page-options="pageSizeOptions"
            hover
            :height="`calc(100vh - 200px)`"
        >
            <!-- <template #loading>
                <v-skeleton-loader type="table-row@8"/>
            </template> -->
            <template #item.date="{ item }">
                {{ $filters.formatDate(item.date) }}
            </template>
            <template #body.append>
                <tr class="font-weight-bold bg-grey-lighten-2">
                    <td colspan="2">合计 ({{ total }})</td>
                    <td>{{ summary.sb }}</td>
                    <td>{{ summary.sb_yl }}</td>
                    <td>{{ summary.l }}</td>
                    <td>{{ summary.r }}</td>
                    <td>{{ summary.a }}</td>
                    <td>{{ summary.b }}</td>
                    <td>{{ summary.m }}</td>
                    <td>{{ summary.l_yl }}</td>
                    <td>{{ summary.r_yl }}</td>
                    <td>{{ summary.a_yl }}</td>
                    <td>{{ summary.b_yl }}</td>
                    <td>{{ summary.m_yl }}</td>
                    <td>{{ summary.company_yl }}</td>
                </tr>
            </template>
        </v-data-table-server>
    </div>
</template>
<script setup>
import { computed, ref, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { useUserStore } from '../../stores/user';
import { formattedDate, exportExcel, isReachBottom } from '../../js/common';
import { GET_SB_STATISTICS } from '../../js/api/financial_statistics';
import { useToast } from 'vue-toastification';
import { getCurrentInstance } from 'vue'
import moment from 'moment';

const { appContext } = getCurrentInstance()
const toast = useToast();
const userStore = useUserStore();
const records = ref([]);
const total = ref(0);
const page = ref(1);
const perPage = ref(50);
const loading = ref(false);
const tableRef = ref(null);
const scrollEl = ref(null);
const noMoreData = computed(() => {
    return total.value > 0 && records.value.length >= total.value
})
const pageSizeOptions = computed(() => userStore.tablePageSize);
const headers = ref([
    // { title: '序列', value: 'index', fixed: 'start', width: 60 },
    { title: '台号', value: 'group_nickname', fixed: 'start', minWidth: 170 },
    { title: '工作日', value: 'stat_date', minWidth: 100 },
    { title: '三宝总投注分', value: 'sb', minWidth: 80 },
    { title: '三宝选手赢亏分', value: 'sb_yl', minWidth: 80 },
    { title: '小六总投注分', value: 'l', minWidth: 80 },
    { title: '大六总投注分', value: 'r', minWidth: 80 },
    { title: '龙7总投注分', value: 'a', minWidth: 80 },
    { title: '熊8总投注分', value: 'b', minWidth: 80 },
    { title: '完美(双)总投注分', value: 'm', minWidth: 80 },
    { title: '小六选手赢亏', value: 'l_yl', minWidth: 80 },
    { title: '大六选手赢亏', value: 'r_yl', minWidth: 80 },
    { title: '龙7选手赢亏', value: 'a_yl', minWidth: 80 },
    { title: '熊8选手赢亏', value: 'b_yl', minWidth: 80 },
    { title: '完美(双)选手赢亏', value: 'm_yl', minWidth: 80 },
    { title: '公司利润', value: 'company_yl', minWidth: 80 }
]);
const summary = ref({
    sb: 0,
    sb_yl: 0,
    l: 0,
    r: 0,
    a: 0,
    b: 0,
    k: 0,
    m: 0,
    k_yl: 0,
    q_yl: 0,
    q: 0,
    l_yl: 0,
    r_yl: 0,
    a_yl: 0,
    b_yl: 0,
    m_yl: 0,
    company_yl: 0
})
const isExporting = ref(false);
const groups = computed(() => userStore.groups);
const fromDateMenu = ref(false);
const toDateMenu = ref(false);
const filters = ref({
    start_date: moment().startOf('day').toDate(),
    start_time: '00:00:00',
    end_date: moment().startOf('day').toDate(),
    end_time: '23:59:59',
    group_nickname: null
});

const searchData = () => {
    records.value = [];
    total.value = 0;
    page.value = 1;
    getRecords();
};

const getRecords = async () => {
    loading.value = true;
    try {
        const res = await GET_SB_STATISTICS(
            filters.value.start_date && filters.value.start_time ? moment(filters.value.start_date).format('YYYY-MM-DD') + ' ' + filters.value.start_time : null,
            filters.value.end_date && filters.value.end_time ? moment(filters.value.end_date).format('YYYY-MM-DD') + ' ' + filters.value.end_time : null,
            filters.value.group_nickname, 
            page.value, 
            perPage.value
        );
        if (res.code == 200) {
            const resData = res.data.list.map((item, index) => ({ ...item, index: (page.value - 1) * perPage.value + index + 1 }));
            if (page.value === 1) {
                records.value = resData;
            } else {
                records.value = [...records.value, ...resData];
            }
            total.value = res.data.total;
            summary.value = res.data.summary; 
        }
    } catch (error) {
        console.error('Error fetching records:', error);
    } finally {
        loading.value = false;
    }
}

const exportTable = async () => {
    isExporting.value = true;
    try {
        const res = await GET_SB_STATISTICS(
            filters.value.start_date && filters.value.start_time ? moment(filters.value.start_date).format('YYYY-MM-DD') + ' ' + filters.value.start_time : null,
            filters.value.end_date && filters.value.end_time ? moment(filters.value.end_date).format('YYYY-MM-DD') + ' ' + filters.value.end_time : null,
            filters.value.group_nickname, 
            1, 
            total.value || 10000
        );
        if (res.code == 200) {
            const data = res.data.list.map(item => ({
                '台号': item.group_nickname,
                '工作日': appContext.config.globalProperties.$filters.formatDate(item.stat_date),
                '三宝总投注分': item.sb,
                '三宝选手赢亏分': item.sb_yl,
                '小六(单)总投注分': item.l,
                '大六(单)总投注分': item.r,
                '龙7(单)总投注分': item.a,
                '熊8(单)总投注分': item.b,
                '完美(双)总投注分': item.m,
                '小六(单)选手赢亏': item.l_yl,
                '大六(单)选手赢亏': item.r_yl,
                '龙7(单)选手赢亏': item.a_yl,
                '熊8(单)选手赢亏': item.b_yl,
                '完美(双)选手赢亏': item.m_yl,
                '公司利润': item.company_yl
            }));
            
            exportExcel(data, `三宝统计-${formattedDate(new Date())}`);
        } else {
            toast.error(res.msg || '获取数据失败，无法导出表格');
        }
    } catch (error) {
        console.error('Error exporting records:', error);
        toast.error('导出失败，请稍后再试');
    } finally {
        isExporting.value = false;
    }
}


const onTableScroll = async (e) => {
    const isBottom = isReachBottom(e)
    if (!isBottom) return
    if (loading.value || noMoreData.value) return

    if (loading.value) {
        return
    }
    page.value += 1
    await getRecords()
}

const bindTableBodyScroll = () => {
    unbindTableBodyScroll()

    const rootEl = tableRef.value?.$el
    if (!rootEl) return

    scrollEl.value = rootEl.querySelector('.v-table__wrapper')
    if (!scrollEl.value) return

    scrollEl.value.addEventListener('scroll', onTableScroll, { passive: true })
}

const unbindTableBodyScroll = () => {
    if (scrollEl.value) {
        scrollEl.value.removeEventListener('scroll', onTableScroll)
        scrollEl.value = null
    }
}

onMounted(async () => {
    getRecords();
    await nextTick()
    bindTableBodyScroll()
})

onBeforeUnmount(() => {
    unbindTableBodyScroll()
})
</script>