import './globals.css';
import './demo.css';
import {DemoProvider} from '../components/demo/StoreProvider';
export const metadata={title:'MACMARKET | Demo storefront',description:'Demonstration storefront. No actual purchases.',robots:{index:false,follow:false}};
export default function Layout({children}){return <html lang="en"><body><DemoProvider>{children}</DemoProvider></body></html>}
