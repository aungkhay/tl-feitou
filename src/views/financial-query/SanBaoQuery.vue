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
                                clearable
                                @click:clear="filters.start_date = null; filters.start_time = null"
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
                                clearable
                                @click:clear="filters.end_date = null; filters.end_time = null"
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
                            <v-btn color="primary" @click="searchData" block><v-icon>mdi-magnify</v-icon> 查询</v-btn>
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
            fixed-header
            :height="`calc(100vh - 200px)`"
        >
            <!-- <template #loading>
                <v-skeleton-loader type="table-row@8"/>
            </template> -->
            <template #item.shoe_round="{ item }">
                <span>{{ item.cc }} - {{ item.jc }}</span>
            </template>
            <template #item.kj="{ item }">
                <span>{{ checkResult(item.kj) }}</span>
            </template>
            <template #body.append>
                <tr class="font-weight-bold bg-grey-lighten-2">
                    <td colspan="3">合计 ({{ total }})</td>
                    <td>{{ summary.total_xd }}</td> 
                    <td>{{ summary.total_zd }}</td> 
                    <td>{{ summary.total_h }}</td> 
                    <td>{{ summary.total_l }}</td> 
                    <td>{{ summary.total_r }}</td>
                    <td>{{ summary.total_a }}</td>
                    <td>{{ summary.total_b }}</td>
                    <td>{{ summary.total_m }}</td> 
                    <td></td>
                    <td>{{ summary.total_xd_yl }}</td> 
                    <td>{{ summary.total_zd_yl }}</td> 
                    <td>{{ summary.total_h_yl }}</td> 
                    <td>{{ summary.total_l_yl }}</td>
                    <td>{{ summary.total_r_yl }}</td>
                    <td>{{ summary.total_a_yl }}</td>
                    <td>{{ summary.total_b_yl }}</td> 
                    <td>{{ summary.total_m_yl }}</td> 
                    <td>{{ summary.total_yl }}</td> 
                </tr>
            </template>
        </v-data-table-server>
    </div>
</template>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { useUserStore } from '../../stores/user';
import { GET_SANBAO_DETAILS_QUERY } from '../../js/api/financial_inquiries';
import { formattedDate, exportExcel, checkResult, isReachBottom } from '../../js/common';
import { useToast } from 'vue-toastification';
import moment from 'moment';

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
    { title: '日期', value: 'stat_date', fixed: 'start', width: 100 },
    { title: '台号', value: 'group_nickname', fixed: 'start', minWidth: 170 },
    { title: '靴局', value: 'shoe_round', minWidth: 90 },
    { title: '闲对(虎单)', value: 'xd', minWidth: 60 },
    { title: '庄对(龙单)', value: 'zd', minWidth: 60 },
    { title: '和', value: 'h', minWidth: 60 },
    { title: '小六', value: 'l', minWidth: 60 },
    { title: '大六', value: 'r', minWidth: 60 },
    { title: '龙7', value: 'a', minWidth: 60 },
    { title: '熊8', value: 'b', minWidth: 60 },
    { title: '完美(虎双)', value: 'm', minWidth: 60 },
    { title: '开奖结果', value: 'kj', minWidth: 100 },
    { title: '闲对(虎单)输赢', value: 'xd_yl', minWidth: 80 },
    { title: '庄对(龙单)输赢', value: 'zd_yl', minWidth: 80 },
    { title: '和输赢', value: 'h_yl', minWidth: 80 },
    { title: '小六输赢', value: 'l_yl', minWidth: 80 },
    { title: '大六输赢', value: 'r_yl', minWidth: 80 },
    { title: '龙7输赢', value: 'a_yl', minWidth: 80 },
    { title: '熊8输赢', value: 'b_yl', minWidth: 80 },
    { title: '完美(虎双)输赢', value: 'm_yl', minWidth: 80 },
    { title: '本局输赢', value: 'yl', minWidth: 80 },
    // { title: '备注', value: 'remark', minWidth: 150 }
]);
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
const summary = ref({
    total_h: 0,
    total_h_yl: 0,
    total_k_yl: 0,
    total_l: 0,
    total_l_yl: 0,
    total_r: 0,
    total_r_yl: 0,
    total_a: 0,
    total_a_yl: 0,
    total_b: 0,
    total_b_yl: 0,
    total_m: 0,
    total_m_yl: 0,
    total_q: 0,
    total_q_yl: 0,
    total_xd: 0,
    total_xd_yl: 0,
    total_yl: 0,
    total_zd: 0,
    total_zd_yl: 0,
})

const searchData = () => {
    records.value = [];
    total.value = 0;
    page.value = 1;
    getRecords();
}

const getRecords = async () => {
    loading.value = true;
    try {
        const res = await GET_SANBAO_DETAILS_QUERY(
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
        console.error(error);
    } finally {
        loading.value = false;
    }
}

const exportTable = async () => {
    isExporting.value = true;
    try {
        const res = await GET_SANBAO_DETAILS_QUERY(
            filters.value.start_date && filters.value.start_time ? moment(filters.value.start_date).format('YYYY-MM-DD') + ' ' + filters.value.start_time : null,
            filters.value.end_date && filters.value.end_time ? moment(filters.value.end_date).format('YYYY-MM-DD') + ' ' + filters.value.end_time : null,
            filters.value.group_nickname,
            1,
            total.value || 10000
        );

        if (res.code == 200) {
            const data = res.data.list.map(item => ({
                '序列': item.index,
                '日期': item.stat_date,
                '台号': item.group_nickname,
                '靴局': `${item.cc} - ${item.jc}`,
                '闲对(虎单)': item.xd,
                '庄对(龙单)': item.zd,
                '和': item.h,
                '小六': item.l,
                '大六' : item.r,
                '龙7' : item.a,
                '熊8' : item.b,
                '完美(虎双)': item.m,
                '开奖结果': item.kj,
                '闲对(虎单)输赢': item.xd_yl,
                '庄对(龙单)输赢': item.zd_yl,
                '和输赢': item.h_yl,
                '小六输赢': item.l_yl,
                '大六输赢': item.r_yl,
                '龙7输赢': item.a_yl,
                '熊8输赢': item.b_yl,
                '完美(虎双)输赢': item.m_yl,
                '幸运7输赢': item.q_yl,
                '本局输赢': item.yl
            }));
            exportExcel(data, `三宝查询-${formattedDate(new Date())}`);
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