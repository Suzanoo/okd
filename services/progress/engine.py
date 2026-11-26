"""PS-1: pinned headless Desktop Create composition; no rebuild endpoint."""
def create(source, output, scratch, *, basis='equal', cutoff='5', distribution='auto',
           field=None, initialization='xml_field'):
    from progress_studio.infrastructure.excel import ImportWorkbookWriter
    from progress_studio.infrastructure.schedule_xml import NormalizedScheduleXmlReader
    from progress_studio.services.import_service import ImportService
    from progress_studio.services.schedule_service import ScheduleService
    from progress_studio.services.schedule_workbook_service import ScheduleWorkbookService
    from progress_studio.services.timescale_service import TimescaleService
    from progress_studio.services.amount_service import AmountService
    from progress_studio.services.progress_service import ProgressService
    from progress_studio.services.distribution_service import DistributionService
    from progress_studio.services.okd_service import OkdService
    from progress_studio.services.monthly_main_service import MonthlyMainService
    if cutoff not in {str(i) for i in range(1,8)}:
        raise ValueError('Invalid cutoff')
    if distribution not in {'auto','flat','front','back','bell'}:
        raise ValueError('Invalid distribution')
    scratch.mkdir(parents=True, exist_ok=True)
    paths=[scratch/f'{i}.xlsx' for i in range(6)]
    ImportService(NormalizedScheduleXmlReader(), ScheduleService(), ImportWorkbookWriter()).import_xml(
        source, paths[0], weight_basis=basis, amount_field=field, amount_initialization=initialization)
    ScheduleWorkbookService().prepare(paths[0], paths[1])
    TimescaleService().build(paths[1],paths[2],cutoff)
    amount=AmountService()
    amount.build_mapping(paths[2],1.0)
    amount.apply_mapping(paths[2],paths[3])
    ProgressService().build(paths[3],paths[4])
    DistributionService().generate(paths[4],paths[5],method=distribution,debug=False)
    OkdService().build(paths[5],paths[5])
    MonthlyMainService().build(paths[5],output)
