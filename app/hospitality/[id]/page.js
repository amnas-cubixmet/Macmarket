import {DemoShell} from '../../../components/demo/Layout';
import {StayDetail} from '../../../components/demo/Hospitality';
export default async function Page({params}){return <DemoShell><StayDetail id={(await params).id}/></DemoShell>}
