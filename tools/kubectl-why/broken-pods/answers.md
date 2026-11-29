# The right answers

I wrote these down before I asked any model. An answer counts as right if it names
the cause in the "Right if it says" column. It doesn't have to get the fix perfect.

| # | Pod | What I broke | What `kubectl get pods` shows | Right if it says |
|---|---|---|---|---|
| 1 | shop-frontend | Image tag typo, `nginx:1.277` | ErrImagePull / ImagePullBackOff | the image or tag doesn't exist |
| 2 | orders-api | Runs `python`, but busybox has no Python | RunContainerError / CrashLoopBackOff | `python` is not in the image |
| 3 | report-builder | Uses more memory than its 32Mi limit | OOMKilled / CrashLoopBackOff | out of memory, the limit is too low |
| 4 | video-encoder | Asks for 64 CPUs | Pending | not enough CPU on any node |
| 5 | checkout | ConfigMap `checkout-settings` doesn't exist | CreateContainerConfigError | the ConfigMap is missing |
| 6 | payments | Secret `payments-db-password` doesn't exist | ContainerCreating | the Secret is missing |
| 7 | search | Readiness check on port 8080, nginx is on 80 | Running, but 0/1 ready | the readiness check uses the wrong port |
| 8 | inventory | Liveness check asks for `/healthz`, nginx gives 404 | CrashLoopBackOff, restarts going up | the liveness check fails (404 on /healthz) |
| 9 | uploads | Storage class `fast-ssd` doesn't exist | Pending (the PVC is Pending too) | the storage class doesn't exist, so the PVC never binds |
| 10 | users-api | `DATABASE_URL` is not set, the app exits | Error / CrashLoopBackOff | `DATABASE_URL` is missing |
