#include <iostream>
using namespace std;

int main() {
    
    int n;
    cin>>n;

    vector<int> arr;

    for(int i=0;i<n;i++){
        int t;
        cin>>t;
        arr.push_back(t);
    }

    int key;
    cout<<"Enter the value to search: ";
    cin>>key;

    int s=0,e=n-1;
    int mid = s + ((e-s)/2);

    while(s<e){
        if(arr[mid]>= arr[0]){
            s=mid+1;
        }
        else{
            e=mid;
        }
        mid = s+((e-s)/2);
    }

    bool isFound = false;

    if(key == arr[s]){
        isFound = true;
    }
    else if(key >= arr[s] && key <= arr[n-1]){
        e=n-1;
    }
    else{
        e=s-1;
        s=0;
    }
    
    mid = s + ((e-s)/2);
    while(s<=e){
        if(key==arr[mid]) {
            isFound = true;
            break;
        }
        else if(key>arr[mid]) {
            s=mid+1;
        }
        else{
            e=mid-1;
        }
        mid = s + ((e-s)/2);
    }

    cout<<(isFound?"Found":"Not Found")<<endl;

    
    return 0;
}