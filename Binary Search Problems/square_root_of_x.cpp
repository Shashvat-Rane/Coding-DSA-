#include <iostream>
using namespace std;

double morePrecision(int val,int precision,int n){
    double ans = val;
    double fact = 1;

    for (int i=0;i<precision;i++){
        fact/=10;
        for(double j = ans;j*j<n;j+=fact){
            ans=j;
        }
    }
    return ans;
}

int main() {
    
    int n;
    cin>>n;

    int s = 1,e=n-1;
    int mid = s + ((e-s)/2);
    int ans = 0;
    while(s<=e){
        if(mid*mid == n){
            ans = mid;
            break;
        }
        else if(mid*mid < n){
            ans = mid;
            s=mid+1;
        }
        else{
            e=mid-1;
        }
        mid=s+((e-s)/2);
    }

    cout<<ans<<endl;

    double precisedAns = morePrecision(ans,3,n);
    cout<<precisedAns<<endl;
    return 0;
}