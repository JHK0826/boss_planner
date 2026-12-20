// 주소가 /guide면 로그인 없이 공개 사용 가이드를, 아니면 앱을 그린다.
// App의 로그인·온보딩 확인보다 먼저 갈라야 로그인하지 않은 사람도 가이드를 볼 수 있다.
import { useLocation } from "react-router-dom";
import { App } from "./App";
import { isPublicGuidePath } from "./lib/webGuide";
import { PublicGuideScreen } from "./screens/PublicGuideScreen";

export function Root() {
  const { pathname } = useLocation();
  return isPublicGuidePath(pathname) ? <PublicGuideScreen /> : <App />;
}
